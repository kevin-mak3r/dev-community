import type { RequestHandler } from "express";
import { profileInput } from "./validators.js";
import { actor, HttpError, slug } from "../../http.js";
import { profileFields, User } from "./model.js";

export const getMe: RequestHandler = async (req, res) => {
  res.json(await User.findById(actor(req).id).select(profileFields));
};

export const updateMe: RequestHandler = async (req, res) => {
  const input = profileInput.parse(req.body);
  res.json(await User.findByIdAndUpdate(actor(req).id, { $set: input }, { returnDocument: "after", runValidators: true }).select(profileFields));
};

export const getProfile: RequestHandler = async (req, res) => {
  const profile = await User.findOne({ username: slug.parse(req.params.username) }).select(profileFields);
  if (!profile) throw new HttpError(404, "Perfil inexistente");
  res.json(profile);
};
