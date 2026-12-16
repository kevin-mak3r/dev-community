import type { RequestHandler } from "express";
import { Tag } from "./model.js";

export const getTags: RequestHandler = async (_req, res) => {
  res.json(await Tag.find().sort({ slug: 1 }).limit(250).lean());
};
