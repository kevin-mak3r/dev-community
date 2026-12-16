import type { QueryFilter, SortOrder } from "mongoose";
import type { z } from "zod";
import { Post } from "../posts/model.js";
import { pageSize, postAuthor } from "../posts/service.js";
import type { feedInput } from "../posts/validators.js";
import { User } from "../users/model.js";

export async function searchPosts(input: z.infer<typeof feedInput>) {
  const { page = 1, q, tag, topic, author, sort } = input;
  const filter: QueryFilter<typeof Post.prototype> = { hidden: false };
  if (q) filter.$text = { $search: q };
  if (tag) filter.tags = tag;
  if (topic) filter.topic = topic;
  if (author) {
    const user = await User.findOne({ username: author }).select("_id");
    if (!user) return { items: [], page, hasMore: false };
    filter.author = user._id;
  }
  const direction = sort === "old" ? 1 : -1;
  const order: Record<string, SortOrder | { $meta: "textScore" }> = sort === "relevance" && q
    ? { score: { $meta: "textScore" as const }, _id: -1 as const }
    : { createdAt: direction, _id: direction };
  const rows = await Post.find(filter).sort(order).skip((page - 1) * pageSize)
    .limit(pageSize + 1).populate(postAuthor).lean();
  return { items: rows.slice(0, pageSize), page, hasMore: rows.length > pageSize };
}
