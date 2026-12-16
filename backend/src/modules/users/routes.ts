import { Router } from "express";
import { getMe, updateMe, getProfile } from "./controller.js";

export const users = Router();
users.get("/me", getMe);
users.patch("/me", updateMe);
users.get("/:username", getProfile);
