import { Router } from "express";
import { saveReaction, removeReaction } from "./controller.js";

export const reactions = Router();
reactions.put("/:post/reaction", saveReaction);
reactions.delete("/:post/reaction", removeReaction);
