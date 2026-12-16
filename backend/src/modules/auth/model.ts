import { model, Schema } from "mongoose";

export const Session = model("Session", new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  hash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}));
