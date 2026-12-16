import { Router } from "express";
import { getComments, publishComment } from "./controller.js";

export const comments = Router();
comments.get("/:post/comments", getComments);
comments.post("/:post/comments", publishComment);
