#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
ENV_FILE="$BACKEND_DIR/.env"
DB_NAME="bpjs"
DB_APP_USER="bpjs_app"

log() { printf '\n\033[1;32m[install]\033[0m %s\n' "$*"; }
die() { printf '\n[install] ERROR: %s\n' "$*" >&2; exit 1; }

run_as_install_user() {
  if [[ -n "${SUDO_USER:-}" && "$SUDO_USER" != root ]]; then
    sudo -u "$SUDO_USER" env PATH="/usr/bin:/bin" "$@"
  else
    "$@"
  fi
}

[[ "$(id -u)" -eq 0 ]] || die "Run as root: sudo ./install.sh"
command -v apt-get >/dev/null || die "This installer currently supports Ubuntu/Debian (apt-get) only."

log "Installing system dependencies and MariaDB"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg mariadb-server mariadb-client

log "Installing Node.js 22 LTS (NodeSource)"
install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
  | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
chmod 0644 /etc/apt/keyrings/nodesource.gpg
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main\n' \
  "$(dpkg --print-architecture)" > /etc/apt/sources.list.d/nodesource.list
apt-get update
apt-get install -y nodejs

log "Enabling MariaDB"
systemctl enable --now mariadb

if [[ ! -f "$ENV_FILE" ]]; then
  log "Creating backend/.env with generated database and JWT credentials"
  DB_PASSWORD="$(openssl rand -hex 24)"
  JWT_SECRET_VALUE="$(openssl rand -hex 48)"
  ADMIN_PASSWORD="$(openssl rand -hex 16)"
  cat > "$ENV_FILE" <<EOF
MYSQL_HOST=127.0.0.1
MYSQL_USER=$DB_APP_USER
MYSQL_PASSWORD=$DB_PASSWORD
MYSQL_DATABASE=$DB_NAME
PORT=32781
JWT_SECRET=$JWT_SECRET_VALUE
ADMIN_USERNAME=admin
ADMIN_PASSWORD=$ADMIN_PASSWORD
EOF
  chmod 600 "$ENV_FILE"
else
  log "Keeping existing backend/.env"
fi

# Parse simple KEY=value entries from the local env file without sourcing shell code.
get_env() {
  local key="$1"
  awk -F= -v key="$key" '$1 == key {sub(/^[^=]*=/, ""); print; exit}' "$ENV_FILE"
}
DB_PASSWORD="$(get_env MYSQL_PASSWORD)"
DB_HOST="$(get_env MYSQL_HOST)"
DB_APP_USER="$(get_env MYSQL_USER)"
[[ -n "$DB_APP_USER" ]] || die "MYSQL_USER is empty in $ENV_FILE"
[[ "$DB_APP_USER" =~ ^[A-Za-z0-9_]+$ ]] || die "MYSQL_USER may contain only letters, digits, and underscore."
[[ "$DB_PASSWORD" =~ ^[A-Za-z0-9_-]+$ ]] || die "MYSQL_PASSWORD must use only letters, numbers, underscore, or hyphen for SQL setup."
[[ -n "$(get_env JWT_SECRET)" ]] || die "JWT_SECRET is empty in $ENV_FILE"
[[ -n "$DB_HOST" ]] || DB_HOST=127.0.0.1

log "Creating database and restricted application account"
[[ "$DB_PASSWORD" =~ ^[A-Za-z0-9_-]+$ ]] || die "MYSQL_PASSWORD must use only letters, numbers, underscore, or hyphen for SQL setup."
mariadb <<SQL
CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$DB_APP_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
CREATE USER IF NOT EXISTS '$DB_APP_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASSWORD';
ALTER USER '$DB_APP_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
ALTER USER '$DB_APP_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_APP_USER'@'localhost';
GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_APP_USER'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

log "Applying idempotent database schema"
mariadb --host="$DB_HOST" --user="$DB_APP_USER" --password="$DB_PASSWORD" "$DB_NAME" < "$BACKEND_DIR/init.sql"
ITEM_COUNT="$(mariadb --batch --skip-column-names --host="$DB_HOST" --user="$DB_APP_USER" --password="$DB_PASSWORD" "$DB_NAME" -e 'SELECT COUNT(*) FROM inventory_items')"
if [[ "$ITEM_COUNT" -eq 0 ]]; then
  log "Loading initial inventory data"
  mariadb --host="$DB_HOST" --user="$DB_APP_USER" --password="$DB_PASSWORD" "$DB_NAME" < "$BACKEND_DIR/seed_data.sql"
else
  log "Preserving $ITEM_COUNT existing inventory rows"
fi

ADMIN_USERNAME="$(get_env ADMIN_USERNAME)"
ADMIN_PASSWORD="$(get_env ADMIN_PASSWORD)"
[[ -z "$ADMIN_USERNAME" || "$ADMIN_USERNAME" =~ ^[A-Za-z0-9_]+$ ]] || die "ADMIN_USERNAME may contain only letters, digits, and underscore."
[[ -z "$ADMIN_PASSWORD" || "$ADMIN_PASSWORD" =~ ^[A-Za-z0-9_-]+$ ]] || die "ADMIN_PASSWORD may contain only letters, digits, underscore, or hyphen for SQL setup."
if [[ -n "$ADMIN_USERNAME" && -n "$ADMIN_PASSWORD" ]]; then
  log "Creating initial admin account only if none exists"
  ADMIN_HASH="$(cd "$BACKEND_DIR" && node -e 'process.stdout.write(require("bcryptjs").hashSync(process.argv[1], 12))' "$ADMIN_PASSWORD")"
  mariadb --host="$DB_HOST" --user="$DB_APP_USER" --password="$DB_PASSWORD" "$DB_NAME" <<SQL
INSERT INTO admin_users (username, password_hash, name, role)
SELECT '$ADMIN_USERNAME', '$ADMIN_HASH', 'Administrator', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM admin_users);
SQL
  printf '\nInitial login (change after logging in):\n  username: %s\n  password: %s\n\n' "$ADMIN_USERNAME" "$ADMIN_PASSWORD" | tee -a "$ROOT_DIR/INSTALL_CREDENTIALS.txt"
  chmod 600 "$ROOT_DIR/INSTALL_CREDENTIALS.txt"
else
  log "No initial admin credentials configured; admin login must be provisioned separately"
fi

log "Installing backend dependencies and building"
run_as_install_user bash -lc "cd '$BACKEND_DIR' && npm ci && npm run build"

log "Installing frontend dependencies and building"
run_as_install_user bash -lc "cd '$FRONTEND_DIR' && npm ci && npm run build"

log "Installation complete"
printf '\nStart both applications (defaults: frontend 3000, backend 5000):\n  ./run.sh start\n  ./run.sh status\n  ./run.sh stop\n\nBackend API: http://127.0.0.1:5000/api/health\nFrontend:    http://localhost:3000\n'
