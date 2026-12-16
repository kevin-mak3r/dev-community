import { Types } from "mongoose";
import { HttpError } from "../../http.js";
import { profileFields } from "../users/model.js";
import { Reaction } from "../reactions/model.js";
import { Bookmark } from "../bookmarks/model.js";
import { Post } from "./model.js";

export const pageSize = 15;
export const postAuthor = { path: "author", select: profileFields };
export async function visiblePost(id: string) {
  const post = await Post.findOne({ _id: id, hidden: false });
  if (!post) throw new HttpError(404, "Publicación inexistente");
  return post;
}
export async function postDetails(id: string, user?: string) {
  const post = await visiblePost(id);
  const [reactions, mine, bookmarked] = await Promise.all([
    Reaction.aggregate<{ _id: string; count: number }>([
      { $match: { post: new Types.ObjectId(id) } },
      { $group: { _id: "$kind", count: { $sum: 1 } } },
    ]),
    user ? Reaction.findOne({ post: id, user }).select("kind").lean() : null,
    user ? Bookmark.exists({ post: id, user }) : null,
    post.populate(postAuthor),
  ]);
  return { ...post.toObject(), reactions: Object.fromEntries(reactions.map(row => [row._id, row.count])),
    myReaction: mine?.kind ?? null, bookmarked: Boolean(bookmarked) };
}
