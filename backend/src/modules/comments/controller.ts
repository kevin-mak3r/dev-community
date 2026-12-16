import type { RequestHandler } from "express";
import { listCommentsInput, commentInput } from "./validators.js";
import { actor, HttpError, id } from "../../http.js";
import { visiblePost } from "../posts/service.js";
import { profileFields } from "../users/model.js";
import { Comment } from "./model.js";
import { createComment } from "./service.js";

export const getComments: RequestHandler = async (req, res) => {
  const post = id.parse(req.params.post);
  const { parent, page = 1 } = listCommentsInput.parse(req.query);
  await visiblePost(post);
  if (parent && !await Comment.exists({ _id: parent, post, hidden: false })) throw new HttpError(404, "Comentario inexistente");
  const items = await Comment.find({ post, parent: parent ?? null, hidden: false })
    .sort({ createdAt: 1, _id: 1 }).skip((page - 1) * 20).limit(21).populate("author", profileFields).lean();
  res.json({ items: items.slice(0, 20), page, hasMore: items.length > 20 });
};

export const publishComment: RequestHandler = async (req, res) => {
  const user = actor(req);
  const post = id.parse(req.params.post);
  const { body, parent } = commentInput.parse(req.body);
  const comment = await createComment(post, user.id, body, parent);
  res.status(201).json({ id: comment.id });
};
