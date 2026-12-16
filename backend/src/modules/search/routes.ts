import { Router } from "express";
import { searchFeed } from "./controller.js";

export const search = Router();
search.get("/", searchFeed);
