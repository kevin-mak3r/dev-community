import { usernameInput } from "../users/validators.js";
import { z } from "zod";
import { pageInput, slug, text } from "../../http.js";

export const postInput = z.object({
  title: text(160),
  body: text(12000),
  topic: slug,
  tags: z.array(slug).max(8).default([]).transform(tags => [...new Set(tags)]),
  snippets: z.array(z.object({ language: text(40), code: z.string().min(1).max(8000) }).strict()).max(4).default([]),
}).strict();
export const feedInput = z.object({
  ...pageInput, q: text(120).optional(), tag: slug.optional(),
  topic: slug.optional(), author: usernameInput.optional(), sort: z.enum(["new", "old", "relevance"]).default("new"),
}).strict();
