import { z } from "zod";
import { id, pageInput, text } from "../../http.js";

export const listCommentsInput = z.object({ parent: id.optional(), ...pageInput }).strict();
export const commentInput = z.object({ body: text(4000), parent: id.optional() }).strict();
