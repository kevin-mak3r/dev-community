import { model, Schema } from "mongoose";
export const Tag = model("Tag", new Schema({
  slug: { type: String, unique: true, required: true, maxlength: 40 },
}));
