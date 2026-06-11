export interface GoogleSignUpRequest {
  googleIdToken: string;
}

export interface GoogleTokenPayload {
  sub?: string;
  email?: string;
  name?: string;
}
