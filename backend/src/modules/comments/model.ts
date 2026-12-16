import { model, Schema } from "mongoose";

const schema = new Schema({
  post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  parent: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
  depth: { type: Number, min: 0, max: 5, default: 0, required: true },
  body: { type: String, maxlength: 4000, required: true },
  hidden: { type: Boolean, default: false, required: true },
}, { timestamps: true });
schema.index({ post: 1, parent: 1, hidden: 1, createdAt: 1, _id: 1 });
export const Comment = model("Comment", schema);
