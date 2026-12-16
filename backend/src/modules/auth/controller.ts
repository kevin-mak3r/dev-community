import type { RequestHandler } from "express";
import { HttpError } from "../../http.js";
import { User, profileFields } from "../users/model.js";
import { Session } from "./model.js";
import { createSession, hashPassword, sessionLifetime, sessionToken, tokenHash, verifyPassword } from "./service.js";
import { loginInput, registerInput } from "./validators.js";

const cookieName = "devcommunity_session";
export const register: RequestHandler = async (req, res) => {
  const { password, ...input } = registerInput.parse(req.body);
  const user = await User.create({ ...input, passwordHash: await hashPassword(password) });
  res.status(201).json({ id: user.id, username: user.username });
};

export function sessionControllers(secure: boolean) {
  const cookie = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" };
  const login: RequestHandler = async (req, res) => {
    const { email, password } = loginInput.parse(req.body);
    const user = await User.findOne({ email }).select(profileFields + " +passwordHash");
    const hash = user?.passwordHash ?? "00000000000000000000000000000000:" + "0".repeat(128);
    if (!await verifyPassword(password, hash) || !user) throw new HttpError(401, "Credenciales incorrectas");
    const previous = sessionToken(req);
    if (previous) await Session.deleteOne({ hash: tokenHash(previous) });
    res.cookie(cookieName, await createSession(user.id), { ...cookie, maxAge: sessionLifetime });
    res.json({ id: user.id, username: user.username, displayName: user.displayName, role: user.role });
  };
  const logout: RequestHandler = async (req, res) => {
    const current = sessionToken(req);
    if (current) await Session.deleteOne({ hash: tokenHash(current) });
    res.clearCookie(cookieName, cookie).sendStatus(204);
  };
  return { login, logout };
}
