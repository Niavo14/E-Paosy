import * as express from "express";

import { AccountController } from "../controllers";

export const authRouter = express.Router();

authRouter.post("/sign-up", AccountController.signUp);
authRouter.post("/sign-up-google", AccountController.signInWithGoogle);
authRouter.post("/sign-in", AccountController.signIn);
authRouter.post("/change-password", AccountController.changePassword);
authRouter.post("/sign-out", AccountController.signOut);
authRouter.post("/update-profile", AccountController.updateProfile);
authRouter.post("/validate-session", AccountController.validateSession);
authRouter.post("/delete-account", AccountController.deleteAccount);
