import { z } from "zod";
import { text } from "../../http.js";

export const profileInput = z.object({ displayName: text(80), bio: z.string().trim().max(500) }).strict();
