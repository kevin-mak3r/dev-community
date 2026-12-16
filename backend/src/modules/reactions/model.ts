import { model, Schema } from "mongoose";
const schema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  kind: { type: String, enum: ["like", "insightful"], required: true },
}, { timestamps: true });
schema.index({ post: 1, user: 1 }, { unique: true });
export const Reaction = model("Reaction", schema);
