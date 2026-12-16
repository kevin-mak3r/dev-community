import { model, Schema } from "mongoose";

const snippet = new Schema({
  language: { type: String, maxlength: 40, required: true },
  code: { type: String, maxlength: 8000, required: true },
}, { _id: false });
const schema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, maxlength: 160 },
  body: { type: String, required: true, maxlength: 12000 },
  snippets: { type: [snippet], default: [] },
  tags: { type: [String], default: [] },
  topic: { type: String, required: true },
  hidden: { type: Boolean, required: true, default: false },
}, { timestamps: true });
schema.index({ hidden: 1, createdAt: -1, _id: -1 });
schema.index({ hidden: 1, topic: 1, createdAt: -1 });
schema.index({ hidden: 1, tags: 1, createdAt: -1 });
schema.index({ author: 1, hidden: 1, createdAt: -1 });
schema.index({ title: "text", body: "text" }, { default_language: "none", weights: { title: 4 } });
export const Post = model("Post", schema);
