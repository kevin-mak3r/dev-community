import { model, Schema } from "mongoose";
export const Topic = model("Topic", new Schema({
  slug: { type: String, unique: true, required: true, maxlength: 40 },
  name: { type: String, required: true, maxlength: 80 },
}));
