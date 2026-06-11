import { OAuth2Client } from "google-auth-library";

export class GooglelocalAuthService {
  private static getClient() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) throw new Error("Missing env GOOGLE_CLIENT_ID");
    return new OAuth2Client(clientId);
  }

  // ✅ Vérifie un id_token JWT (flow classique)
  static async verifyIdToken(idToken: string) {
    const client = this.getClient();
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload) throw new Error("Invalid Google token payload");
    return { sub: payload.sub, email: payload.email, name: payload.name };
  }

  // ✅ Vérifie un accessToken (fallback expo-auth-session)
  static async verifyAccessToken(accessToken: string) {
    const res = await fetch(`https://www.googleapis.com/userinfo/v2/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) throw new Error("Invalid Google access token");
    const data = (await res.json()) as { id: string; email: string; name: string };
    return { sub: data.id, email: data.email, name: data.name };
  }

  // ✅ Méthode universelle — détecte automatiquement le type de token
  static async verifyToken(token: string) {
    // Un id_token JWT commence toujours par "eyJ"
    if (token.startsWith("eyJ")) {
      return this.verifyIdToken(token);
    }
    return this.verifyAccessToken(token);
  }
}
