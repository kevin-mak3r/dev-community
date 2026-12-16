import { z } from "zod";
import { id, text } from "../../http.js";

export const reportInput = z.object({ type: z.enum(["post", "comment"]), target: id, reason: text(500) }).strict();
export const resolutionInput = z.object({ action: z.enum(["dismissed", "hidden"]) }).strict();
