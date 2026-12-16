import { Router } from "express";
import { getTags } from "./controller.js";

export const tags = Router();
tags.get("/", getTags);
