import type { RequestHandler } from "express";
import { reactionInput } from "./validators.js";
import { actor, id } from "../../http.js";
import { visiblePost } from "../posts/service.js";
import { Reaction } from "./model.js";

export const saveReaction: RequestHandler = async (req, res) => {
  const user = actor(req).id;
  const post = id.parse(req.params.post);
  const { kind } = reactionInput.parse(req.body);
  await visiblePost(post);
  await Reaction.updateOne({ user, post }, { $set: { kind } }, { upsert: true, runValidators: true });
  res.sendStatus(204);
};

export const removeReaction: RequestHandler = async (req, res) => {
  await Reaction.deleteOne({ user: actor(req).id, post: id.parse(req.params.post) });
  res.sendStatus(204);
};
