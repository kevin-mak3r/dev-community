import { usernameInput } from "../users/validators.js";
import { z } from "zod";
import { text } from "../../http.js";

export const loginInput = z.object({
  email: z.email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(12).max(128),
}).strict();
export const registerInput = loginInput.extend({ username: usernameInput, displayName: text(80) });
