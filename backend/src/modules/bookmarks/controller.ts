import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { actor, id, pagination } from "../../http.js";
import { pageSize, postAuthor, visiblePost } from "../posts/service.js";
import { Post } from "../posts/model.js";
import { Bookmark } from "./model.js";

export const saveBookmark: RequestHandler = async (req, res) => {
  const user = actor(req).id;
  const post = id.parse(req.params.post);
  await visiblePost(post);
  await Bookmark.updateOne({ user, post }, { $setOnInsert: { user, post } }, { upsert: true });
  res.sendStatus(204);
};

export const removeBookmark: RequestHandler = async (req, res) => {
  await Bookmark.deleteOne({ user: actor(req).id, post: id.parse(req.params.post) });
  res.sendStatus(204);
};

export const getSavedPosts: RequestHandler = async (req, res) => {
  const user = new Types.ObjectId(actor(req).id);
  const { page = 1 } = pagination.parse(req.query);
  const rows = await Bookmark.aggregate([
    { $match: { user } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $lookup: { from: Post.collection.name, localField: "post", foreignField: "_id", as: "post" } },
    { $unwind: "$post" },
    { $match: { "post.hidden": false } },
    { $skip: (page - 1) * pageSize },
    { $limit: pageSize + 1 },
    { $replaceWith: "$post" },
  ]);
  const items = await Post.populate(rows.slice(0, pageSize), postAuthor);
  res.json({ items, page, hasMore: rows.length > pageSize });
};
