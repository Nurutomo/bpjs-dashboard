import bcrypt from "bcryptjs";
import { createInterface } from "readline/promises";
import { stdin, stdout } from "process";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "./db";

interface AdminUser extends RowDataPacket {
  id: number;
  name: string;
}

function validateUsername(username: string): string {
  const normalized = username.trim();
  if (!/^[A-Za-z0-9_]{1,50}$/.test(normalized)) {
    throw new Error("Username must be 1-50 characters and contain only letters, numbers, or underscores.");
  }
  return normalized;
}

function validateName(name: string): string {
  const normalized = name.trim();
  if (!normalized || normalized.length > 100) {
    throw new Error("Name must contain 1-100 characters.");
  }
  return normalized;
}

async function promptPassword(label: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Password entry requires an interactive terminal.");
  }

  stdout.write(label);
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();

  return new Promise((resolve, reject) => {
    let password = "";

    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
    };

    const onData = (chunk: string | Buffer) => {
      for (const character of chunk.toString()) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(password);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = password.slice(0, -1);
        } else if (character >= " ") {
          password += character;
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function getConfirmedPassword(): Promise<string> {
  const password = await promptPassword("New password (minimum 12 characters): ");
  if (password.length < 12) {
    throw new Error("Password must be at least 12 characters.");
  }

  const confirmation = await promptPassword("Confirm password: ");
  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }
  return password;
}

async function main(): Promise<void> {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const action = (await rl.question("Choose action (create/update): ")).trim().toLowerCase();
    if (action !== "create" && action !== "update") {
      throw new Error("Action must be 'create' or 'update'.");
    }

    if (action === "create") {
      const username = validateUsername(await rl.question("Username: "));
      const name = validateName(await rl.question("Display name: "));
      const password = await getConfirmedPassword();
      const passwordHash = await bcrypt.hash(password, 12);
      await pool.execute<ResultSetHeader>(
        "INSERT INTO admin_users (username, password_hash, name, role) VALUES (?, ?, ?, 'admin')",
        [username, passwordHash, name]
      );
      console.log(`Admin user '${username}' created.`);
      return;
    }

    const currentUsername = validateUsername(await rl.question("Existing username: "));
    const [rows] = await pool.execute<AdminUser[]>(
      "SELECT id, name FROM admin_users WHERE username = ? LIMIT 1",
      [currentUsername]
    );
    const existing = rows[0];
    if (!existing) {
      throw new Error(`Admin user '${currentUsername}' was not found.`);
    }

    const usernameInput = (await rl.question(`New username [${currentUsername}]: `)).trim();
    const username = usernameInput ? validateUsername(usernameInput) : currentUsername;
    const nameInput = (await rl.question(`Display name [${existing.name}]: `)).trim();
    const name = nameInput ? validateName(nameInput) : existing.name;
    const password = await getConfirmedPassword();
    const passwordHash = await bcrypt.hash(password, 12);

    await pool.execute<ResultSetHeader>(
      "UPDATE admin_users SET username = ?, password_hash = ?, name = ? WHERE id = ?",
      [username, passwordHash, name, existing.id]
    );
    console.log(`Admin user '${currentUsername}' updated to '${username}'.`);
  } finally {
    rl.close();
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
