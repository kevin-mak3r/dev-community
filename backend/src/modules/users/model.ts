import { model, Schema } from "mongoose";

const schema = new Schema({
  username: { type: String, required: true, unique: true, maxlength: 40 },
  email: { type: String, required: true, unique: true, select: false },
  passwordHash: { type: String, required: true, select: false },
  displayName: { type: String, required: true, maxlength: 80 },
  bio: { type: String, maxlength: 500, default: "" },
  role: { type: String, enum: ["member", "moderator", "admin"], default: "member", required: true },
}, { timestamps: true });

export const User = model("User", schema);
export const profileFields = "username displayName bio role";
