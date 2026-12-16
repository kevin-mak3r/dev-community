import { z } from "zod";

export const reactionInput = z.object({ kind: z.enum(["like", "insightful"]) }).strict();
