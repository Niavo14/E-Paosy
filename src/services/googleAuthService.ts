import { localAuthService } from "./localAuthService";
import { SignInResponse } from "./authService";

// Sign-in via Google -> backend expects { googleIdToken }
// Security: we only send the Google ID token to backend, and backend generates its own JWT.
export const googlelocalAuthService = {
  signInWithGoogle: async (googleIdToken: string): Promise<SignInResponse> => {
    // endpoint: POST /auth/sign-up-google
    // name/password are managed server-side (placeholder password for social accounts)
    return await (localAuthService as any).signInWithGoogle(googleIdToken);
  },
};
