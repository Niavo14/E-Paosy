import AsyncStorage from "@react-native-async-storage/async-storage";

const OTP_KEY = "password_reset_otp";
const EMAIL_CHANGE_OTP_KEY = "email_change_otp";
const OTP_EXPIRY_MINUTES = 10;

interface OTPData {
  code: string;
  email: string;
  expiresAt: number;
}

export const otpService = {
  async sendOTP(email: string, username: string): Promise<void> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000;

    const otpData: OTPData = { code, email, expiresAt };
    await AsyncStorage.setItem(OTP_KEY, JSON.stringify(otpData));

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.EXPO_PUBLIC_BREVO_API_KEY!,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          email: process.env.EXPO_PUBLIC_BREVO_FROM_EMAIL,
          name: process.env.EXPO_PUBLIC_BREVO_FROM_NAME,
        },
        to: [{ email }],
        subject: "E-Paosy — Code de réinitialisation",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 32px; border-radius: 12px; border: 1px solid #E2E8F0;">
            <h2 style="color: #0D9488;">E-PAOSY</h2>
            <p>Bonjour <strong>${username}</strong>,</p>
            <p>Voici votre code de réinitialisation de mot de passe :</p>
            <div style="background: #F0FDF4; border: 2px solid #0D9488; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <span style="font-size: 36px; font-weight: 800; color: #0D9488; letter-spacing: 8px;">${code}</span>
            </div>
            <p style="color: #64748B; font-size: 14px;">Ce code expire dans <strong>10 minutes</strong>.</p>
            <p style="color: #64748B; font-size: 14px;">Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.</p>
          </div>
        `,
      }),
    });

    const data = await response.json();
    console.log("[OTP] Brevo response:", JSON.stringify(data));

    if (!response.ok) {
      console.error("[OTP] Brevo error:", JSON.stringify(data));
      throw new Error(
        "Impossible d'envoyer l'email. Vérifiez votre connexion.",
      );
    }

    console.log("[OTP] Email envoyé avec succès, messageId:", data.messageId);
  },

  async verifyOTP(email: string, code: string): Promise<boolean> {
    const stored = await AsyncStorage.getItem(OTP_KEY);
    if (!stored) throw new Error("Aucun code de réinitialisation trouvé");

    const otpData: OTPData = JSON.parse(stored);

    if (otpData.email !== email) throw new Error("Email incorrect");
    if (Date.now() > otpData.expiresAt)
      throw new Error("Code expiré. Veuillez recommencer.");
    if (otpData.code !== code) throw new Error("Code incorrect");

    return true;
  },

  async clearOTP(): Promise<void> {
    await AsyncStorage.removeItem(OTP_KEY);
  },

  async sendEmailChangeOTP(email: string, username: string): Promise<void> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000;

    const otpData: OTPData = { code, email, expiresAt };
    await AsyncStorage.setItem(EMAIL_CHANGE_OTP_KEY, JSON.stringify(otpData));

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.EXPO_PUBLIC_BREVO_API_KEY!,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          email: process.env.EXPO_PUBLIC_BREVO_FROM_EMAIL,
          name: process.env.EXPO_PUBLIC_BREVO_FROM_NAME,
        },
        to: [{ email }],
        subject: "E-Paosy — Vérification de votre adresse email",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 32px; border-radius: 12px; border: 1px solid #E2E8F0;">
            <h2 style="color: #0D9488;">E-PAOSY</h2>
            <p>Bonjour <strong>${username}</strong>,</p>
            <p>Vous avez demandé à modifier votre adresse email. Voici votre code de vérification :</p>
            <div style="background: #F0FDF4; border: 2px solid #0D9488; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <span style="font-size: 36px; font-weight: 800; color: #0D9488; letter-spacing: 8px;">${code}</span>
            </div>
            <p style="color: #64748B; font-size: 14px;">Ce code expire dans <strong>10 minutes</strong>.</p>
            <p style="color: #64748B; font-size: 14px;">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
          </div>
        `,
      }),
    });

    const data = await response.json();
    console.log("[OTP] Email change Brevo response:", JSON.stringify(data));

    if (!response.ok) {
      console.error("[OTP] Email change Brevo error:", JSON.stringify(data));
      throw new Error(
        "Impossible d'envoyer l'email. Vérifiez votre connexion.",
      );
    }

    console.log(
      "[OTP] Email change envoyé avec succès, messageId:",
      data.messageId,
    );
  },

  async verifyEmailChangeOTP(email: string, code: string): Promise<boolean> {
    const stored = await AsyncStorage.getItem(EMAIL_CHANGE_OTP_KEY);
    if (!stored) throw new Error("Aucun code de vérification trouvé");

    const otpData: OTPData = JSON.parse(stored);

    if (otpData.email !== email) throw new Error("Email incorrect");
    if (Date.now() > otpData.expiresAt)
      throw new Error("Code expiré. Veuillez recommencer.");
    if (otpData.code !== code) throw new Error("Code incorrect");

    return true;
  },

  async clearEmailChangeOTP(): Promise<void> {
    await AsyncStorage.removeItem(EMAIL_CHANGE_OTP_KEY);
  },
};
