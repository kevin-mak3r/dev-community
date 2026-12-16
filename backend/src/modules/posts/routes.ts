import { Router } from "express";
import { getFeed, getPost, publishPost, updatePost } from "./controller.js";

export const posts = Router();
posts.get("/", getFeed);
posts.get("/:id", getPost);
posts.post("/", publishPost);
posts.put("/:id", updatePost);
posts.patch("/:id", updatePost);
