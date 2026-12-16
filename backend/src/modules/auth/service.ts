import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import type { Request } from "express";
import { User } from "../users/model.js";
import { Session } from "./model.js";

const derive = promisify(scrypt);
export const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64) as Buffer;
  return salt + ":" + key.toString("hex");
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex || hex.length !== 128) return false;
  const expected = Buffer.from(hex, "hex");
  if (expected.length !== 64) return false;
  const key = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(expected, key);
}
export async function createSession(user: string) {
  const token = randomBytes(32).toString("hex");
  await Session.create({ user, hash: tokenHash(token), expiresAt: new Date(Date.now() + sessionLifetime) });
  return token;
}

export function sessionToken(req: Request) {
  return req.headers.cookie?.match(/(?:^|;\s*)devcommunity_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}

export async function authenticate(req: Request) {
  const current = sessionToken(req);
  if (!current) return;
  const session = await Session.findOne({ hash: tokenHash(current), expiresAt: { $gt: new Date() } });
  if (!session) return;
  const user = await User.findById(session.user).select("role");
  if (user && (user.role === "member" || user.role === "moderator" || user.role === "admin")) {
    req.actor = { id: user.id, role: user.role };
  }
}
