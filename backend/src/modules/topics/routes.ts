import { Router } from "express";
import { getTopics, createTopic } from "./controller.js";

export const topics = Router();
topics.get("/", getTopics);
topics.post("/", createTopic);
