import { Router } from "express";
import { getNotifications, markRead } from "./controller.js";

export const notifications = Router();
notifications.get("/", getNotifications);
notifications.patch("/:id", markRead);
