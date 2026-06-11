import { z } from "zod";

export const googleSignUpSchema = z.object({
  googleIdToken: z.string().min(10),
});

export type GoogleSignUpInput = z.infer<typeof googleSignUpSchema>;
