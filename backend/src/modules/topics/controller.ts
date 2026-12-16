import type { RequestHandler } from "express";
import { topicInput } from "./validators.js";
import { actor, HttpError } from "../../http.js";
import { Topic } from "./model.js";

export const getTopics: RequestHandler = async (_req, res) => {
  res.json(await Topic.find().sort({ name: 1 }).limit(250).lean());
};

export const createTopic: RequestHandler = async (req, res) => {
  if (actor(req).role !== "admin") throw new HttpError(403, "Se requiere rol de administración");
  const input = topicInput.parse(req.body);
  res.status(201).json(await Topic.create(input));
};
