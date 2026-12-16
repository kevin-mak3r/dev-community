import type { RequestHandler } from "express";
import { feedInput } from "../posts/validators.js";
import { searchPosts } from "./service.js";

export const searchFeed: RequestHandler = async (req, res) => {
  res.json(await searchPosts(feedInput.parse(req.query)));
};
