#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
ENV_FILE="$BACKEND_DIR/.env"

log() { printf '\n\033[1;32m[admin]\033[0m %s\n' "$*"; }
die() { printf '\n[admin] ERROR: %s\n' "$*" >&2; exit 1; }

[[ -f "$ENV_FILE" ]] || die "Missing $ENV_FILE; run sudo ./install.sh first."

# Read KEY=value without sourcing shell code.
get_env() {
  awk -F= -v key="$1" '$1 == key {sub(/^[^=]*=/, ""); print; exit}' "$ENV_FILE"
}

DB_HOST="$(get_env MYSQL_HOST)"; DB_HOST="${DB_HOST:-127.0.0.1}"
DB_USER="$(get_env MYSQL_USER)"
DB_PASSWORD="$(get_env MYSQL_PASSWORD)"
DB_NAME="$(get_env MYSQL_DATABASE)"; DB_NAME="${DB_NAME:-bpjs}"
[[ -n "$DB_USER" && -n "$DB_PASSWORD" ]] || die "MYSQL_USER/MYSQL_PASSWORD missing in $ENV_FILE."

ADMIN_USERNAME="${ADMIN_USERNAME:-$(get_env ADMIN_USERNAME)}"
ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-$(get_env ADMIN_PASSWORD)}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-$(openssl rand -hex 12)}"

[[ "$ADMIN_USERNAME" =~ ^[A-Za-z0-9_]{1,50}$ ]] || die "Username must be 1-50 characters: letters, numbers, or underscores."
[[ "${#ADMIN_PASSWORD}" -ge 12 ]] || die "Password must be at least 12 characters."

log "Hashing password with bcrypt..."
PASSWORD_HASH="$(cd "$BACKEND_DIR" && node -e 'process.stdout.write(require("bcryptjs").hashSync(process.argv[1], 12))' "$ADMIN_PASSWORD")" \
  || die "bcryptjs not available; run sudo ./install.sh first."

log "Creating or updating admin user '$ADMIN_USERNAME'..."
MYSQL_PWD="$DB_PASSWORD" mysql -h "$DB_HOST" -u "$DB_USER" "$DB_NAME" <<SQL \
  || die "Database access failed; run sudo ./install.sh first."
CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO admin_users (username, password_hash, name, role)
VALUES ('$ADMIN_USERNAME', '$PASSWORD_HASH', 'Administrator', 'admin')
ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'admin';
SQL

log "Admin login is ready."
printf '  Username: %s\n  Password: %s\n' "$ADMIN_USERNAME" "$ADMIN_PASSWORD"
printf '\nLogin at http://localhost:3000 (or your configured frontend port).\n'
printf 'Change the password after first login.\n'
