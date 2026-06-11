import * as SQLite from "expo-sqlite";

export const db = SQLite.openDatabaseSync("epaosy.db");

export function initDatabase() {
  // Active les clés étrangères (utile pour les relations)
  db.execSync("PRAGMA journal_mode = WAL;");
  db.execSync("PRAGMA foreign_keys = ON;");

  // Vérifie si la colonne password est encore NOT NULL
  const tableInfo = db.getAllSync("PRAGMA table_info(accounts)") as any[];
  const passwordColumn = tableInfo.find((col: any) => col.name === "password");
  const needsMigration = passwordColumn && passwordColumn.notnull === 1;

  // Si la table existe avec la contrainte, on la supprime pour la recréer sans
  if (needsMigration) {
    console.log(
      "[DB] Migration nécessaire : suppression de l'ancienne table accounts.",
    );
    // Désactive temporairement les clés étrangères pour pouvoir supprimer la table
    db.execSync("PRAGMA foreign_keys = OFF;");
    db.execSync("DROP TABLE IF EXISTS accounts;");
    db.execSync("PRAGMA foreign_keys = ON;");
  }

  // Création des tables (la table accounts sera créée avec password nullable)
  db.execSync(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT,
      password TEXT,                -- PLUS DE NOT NULL
      googleProviderId TEXT,
      googleEmail TEXT,
      createdAt TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      type TEXT NOT NULL DEFAULT 'CASH',
      amount REAL DEFAULT 0,
      accountId TEXT NOT NULL,
      isActive INTEGER DEFAULT 1,
      color TEXT,
      iconRef TEXT,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS labels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      iconRef TEXT,
      isArchived INTEGER DEFAULT 0,
      accountId TEXT NOT NULL,
      createdAt TEXT DEFAULT (datetime('now')),
      updatedAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL,
      description TEXT DEFAULT '',
      walletId TEXT NOT NULL,
      accountId TEXT NOT NULL,
      goalId TEXT,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (walletId) REFERENCES wallets(id) ON DELETE CASCADE,
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transaction_labels (
      transactionId TEXT NOT NULL,
      labelId TEXT NOT NULL,
      PRIMARY KEY (transactionId, labelId),
      FOREIGN KEY (transactionId) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY (labelId) REFERENCES labels(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      targetAmount REAL NOT NULL,
      currentAmount REAL DEFAULT 0,
      isCompleted INTEGER DEFAULT 0,
      startingDate TEXT NOT NULL,
      endingDate TEXT NOT NULL,
      color TEXT NOT NULL,
      iconRef TEXT NOT NULL,
      walletId TEXT NOT NULL,
      accountId TEXT NOT NULL,
      isArchived INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (walletId) REFERENCES wallets(id) ON DELETE CASCADE,
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );
  `);
}
