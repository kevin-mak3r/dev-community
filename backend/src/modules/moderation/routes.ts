import { Router } from "express";
import { createReport, getReports, getAudit, resolveReport } from "./controller.js";

export const moderation = Router();
moderation.post("/reports", createReport);
moderation.get("/reports", getReports);
moderation.get("/audit", getAudit);
moderation.patch("/reports/:id", resolveReport);
