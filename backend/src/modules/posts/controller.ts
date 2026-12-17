import type { RequestHandler } from "express";
import { actor, HttpError, id } from "../../http.js";
import { searchPosts } from "../search/service.js";
import { Tag } from "../tags/model.js";
import { Topic } from "../topics/model.js";
import { Post } from "./model.js";
import { postDetails } from "./service.js";
import { feedInput, postInput } from "./validators.js";

export const getFeed: RequestHandler = async (req, res) => {
  res.json(await searchPosts(feedInput.parse(req.query)));
};

export const getPost: RequestHandler = async (req, res) => {
  res.json(await postDetails(id.parse(req.params.id), req.actor?.id));
};

export const publishPost: RequestHandler = async (req, res) => {
  const user = actor(req);
  const input = postInput.parse(req.body);
  if (!await Topic.exists({ slug: input.topic })) throw new HttpError(400, "Tema inexistente");
  await Promise.all(input.tags.map(async slug => {
    try {
      await Tag.updateOne({ slug }, { $setOnInsert: { slug } }, { upsert: true });
    } catch (error) {
      if (!(typeof error === "object" && error && "code" in error && error.code === 11000)) throw error;
    }
  }));
  const post = await Post.create({ ...input, author: user.id });
  res.status(201).json({ id: post.id });
};

export const updatePost: RequestHandler = async (req, res) => {
  const user = actor(req);
  const postId = id.parse(req.params.id);
  const input = postInput.parse(req.body);
  const post = await Post.findOne({ _id: postId, hidden: false });
  if (!post) throw new HttpError(404, "Publicación inexistente");
  if (post.author.toString() !== user.id && user.role !== "admin") {
    throw new HttpError(403, "No tienes permiso para editar esta publicación");
  }
  if (!await Topic.exists({ slug: input.topic })) throw new HttpError(400, "Tema inexistente");
  await Promise.all(input.tags.map(async slug => {
    try {
      await Tag.updateOne({ slug }, { $setOnInsert: { slug } }, { upsert: true });
    } catch (error) {
      if (!(typeof error === "object" && error && "code" in error && error.code === 11000)) throw error;
    }
  }));
  const saved = await Post.updateOne(
    { _id: postId, hidden: false, ...(user.role === "admin" ? {} : { author: user.id }) },
    { $set: { title: input.title, body: input.body, topic: input.topic, tags: input.tags, snippets: input.snippets } }
  );
  if (!saved.matchedCount) throw new HttpError(409, "La publicación ya no está disponible");
  res.json({ id: post.id });
};
