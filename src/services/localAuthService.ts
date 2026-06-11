import * as Crypto from "expo-crypto";
import { db } from "../database/db";

const DEFAULT_LABELS = [
  { name: "Frais", color: "#0D9488", iconRef: "bus" },
  { name: "Loyer", color: "#0EA5E9", iconRef: "home" },
  { name: "Nouriture", color: "#EF4444", iconRef: "restaurant" },
  { name: "Ecolage", color: "#F59E0B", iconRef: "school" },
  { name: "Electricité", color: "#8B5CF6", iconRef: "flash" },
];

async function hashPassword(password: string): Promise<string> {
  return await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    password,
  );
}

export const localAuthService = {
  async signUp(username: string, password: string, email?: string) {
    const existing = db.getFirstSync(
      "SELECT id FROM accounts WHERE username = ?",
      [username],
    );
    if (existing)
      throw new Error(`Le nom d'utilisateur "${username}" est déjà utilisé`);

    if (email) {
      const existingEmail = db.getFirstSync(
        "SELECT id FROM accounts WHERE email = ?",
        [email],
      );
      if (existingEmail)
        throw new Error("Cet email est déjà associé à un compte");
    }

    const hashedPassword = await hashPassword(password);
    const id = Crypto.randomUUID();

    db.runSync(
      "INSERT INTO accounts (id, username, email, password) VALUES (?, ?, ?, ?)",
      [id, username, email || null, hashedPassword],
    );

    for (const label of DEFAULT_LABELS) {
      db.runSync(
        "INSERT INTO labels (id, name, color, iconRef, accountId) VALUES (?, ?, ?, ?, ?)",
        [Crypto.randomUUID(), label.name, label.color, label.iconRef, id],
      );
    }

    return { id, username };
  },

  async signIn(username: string, password: string) {
    const account = db.getFirstSync(
      "SELECT * FROM accounts WHERE username = ?",
      [username],
    ) as any;

    if (!account) throw new Error("Compte introuvable");

    if (account.googleProviderId) {
      throw new Error(
        "Ce compte utilise la connexion Google. Veuillez vous connecter avec Google.",
      );
    }

    const hashedPassword = await hashPassword(password);
    if (account.password !== hashedPassword)
      throw new Error("Mot de passe incorrect");

    return { id: account.id, username: account.username };
  },

  async signInWithGoogle(
    googleProviderId: string,
    email: string,
    name: string,
  ) {
    let existing = db.getFirstSync(
      "SELECT * FROM accounts WHERE googleProviderId = ?",
      [googleProviderId],
    ) as any;

    if (existing) {
      return {
        id: existing.id,
        username: existing.username,
        hasPassword: !!existing.password,
      };
    }

    const id = Crypto.randomUUID();
    let username =
      (name || email.split("@")[0])
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 32) || "user";

    let finalUsername = username;
    let i = 1;
    while (
      db.getFirstSync("SELECT id FROM accounts WHERE username = ?", [
        finalUsername,
      ])
    ) {
      finalUsername = `${username}${i++}`;
    }

    db.runSync(
      "INSERT INTO accounts (id, username, email, googleProviderId, googleEmail, password) VALUES (?, ?, ?, ?, ?, NULL)",
      [id, finalUsername, email, googleProviderId, email],
    );

    for (const label of DEFAULT_LABELS) {
      db.runSync(
        "INSERT INTO labels (id, name, color, iconRef, accountId) VALUES (?, ?, ?, ?, ?)",
        [Crypto.randomUUID(), label.name, label.color, label.iconRef, id],
      );
    }

    return { id, username: finalUsername, hasPassword: false };
  },

  async findAccountsByEmail(email: string) {
    const rows = db.getAllSync(
      "SELECT id, username, googleProviderId FROM accounts WHERE email = ?",
      [email],
    ) as any[];
    return rows.map((r: any) => ({
      id: r.id,
      username: r.username,
      isGoogle: !!r.googleProviderId,
    }));
  },

  // Réinitialise le mot de passe pour un compte spécifique (par ID)
  async resetPasswordForAccount(accountId: string, newPassword: string) {
    const account = db.getFirstSync(
      "SELECT * FROM accounts WHERE id = ?",
      [accountId],
    ) as any;

    if (!account) throw new Error("Compte introuvable");
    if (account.googleProviderId)
      throw new Error(
        "Ce compte utilise Google. Pas de mot de passe à réinitialiser.",
      );

    const hashed = await hashPassword(newPassword);
    db.runSync("UPDATE accounts SET password = ? WHERE id = ?", [
      hashed,
      accountId,
    ]);

    return { success: true, username: account.username };
  },

  async changePassword(
    accountId: string,
    oldPassword: string,
    newPassword: string,
  ) {
    const account = db.getFirstSync("SELECT * FROM accounts WHERE id = ?", [
      accountId,
    ]) as any;

    if (!account) throw new Error("Compte introuvable");

    const hashedOld = await hashPassword(oldPassword);
    if (account.password !== hashedOld)
      throw new Error("Ancien mot de passe incorrect");

    const hashedNew = await hashPassword(newPassword);
    db.runSync("UPDATE accounts SET password = ? WHERE id = ?", [
      hashedNew,
      accountId,
    ]);

    return { success: true };
  },

  async updateProfile(accountId: string, username: string, password: string) {
    const existing = db.getFirstSync(
      "SELECT id FROM accounts WHERE username = ? AND id != ?",
      [username, accountId],
    );
    if (existing)
      throw new Error(`Le nom d'utilisateur "${username}" est déjà utilisé`);

    db.runSync("UPDATE accounts SET username = ? WHERE id = ?", [
      username,
      accountId,
    ]);
    return { success: true, account: { id: accountId, username } };
  },

  async deleteAccount(accountId: string, password: string) {
    const account = db.getFirstSync("SELECT * FROM accounts WHERE id = ?", [
      accountId,
    ]) as any;

    if (!account) throw new Error("Compte introuvable");

    if (account.password) {
      const hashed = await hashPassword(password);
      if (account.password !== hashed)
        throw new Error("Mot de passe incorrect");
    }

    db.runSync("DELETE FROM accounts WHERE id = ?", [accountId]);
    return { success: true };
  },

  async findAccountByEmail(email: string) {
    const account = db.getFirstSync(
      "SELECT id, username, googleProviderId FROM accounts WHERE email = ?",
      [email],
    ) as any;
    return account || null;
  },

  async resetPassword(email: string, newPassword: string) {
    const account = db.getFirstSync("SELECT * FROM accounts WHERE email = ?", [
      email,
    ]) as any;

    if (!account) throw new Error("Aucun compte associé à cet email");
    if (account.googleProviderId)
      throw new Error(
        "Ce compte utilise Google. Pas de mot de passe à réinitialiser.",
      );

    const hashedNew = await hashPassword(newPassword);
    db.runSync("UPDATE accounts SET password = ? WHERE id = ?", [
      hashedNew,
      account.id,
    ]);

    return { success: true, username: account.username };
  },
  async getAccountInfo(accountId: string) {
    const account = db.getFirstSync(
      "SELECT id, username, email, googleProviderId FROM accounts WHERE id = ?",
      [accountId],
    ) as any;
    return account || null;
  },

  async updateProfileWithEmail(
    accountId: string,
    username: string,
    email: string,
  ) {
    const existingUsername = db.getFirstSync(
      "SELECT id FROM accounts WHERE username = ? AND id != ?",
      [username, accountId],
    );
    if (existingUsername)
      throw new Error(`Le nom d'utilisateur "${username}" est déjà utilisé`);

    if (email) {
      const existingEmail = db.getFirstSync(
        "SELECT id FROM accounts WHERE email = ? AND id != ?",
        [email, accountId],
      );
      if (existingEmail)
        throw new Error("Cet email est déjà associé à un autre compte");
    }

    db.runSync("UPDATE accounts SET username = ?, email = ? WHERE id = ?", [
      username,
      email || null,
      accountId,
    ]);

    return { success: true, account: { id: accountId, username, email } };
  },
  async setGooglePassword(accountId: string, newPassword: string) {
    const account = db.getFirstSync("SELECT * FROM accounts WHERE id = ?", [
      accountId,
    ]) as any;

    if (!account) throw new Error("Compte introuvable");
    if (account.password)
      throw new Error("Un mot de passe est déjà défini pour ce compte");

    const hashed = await hashPassword(newPassword);
    db.runSync("UPDATE accounts SET password = ? WHERE id = ?", [
      hashed,
      accountId,
    ]);
    return { success: true };
  },
};
