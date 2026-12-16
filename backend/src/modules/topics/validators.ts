import { z } from "zod";
import { slug, text } from "../../http.js";

export const topicInput = z.object({ slug, name: text(80) }).strict();
