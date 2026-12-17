import { model, Schema } from "mongoose";
const schema = new Schema({
  recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  comment: { type: Schema.Types.ObjectId, ref: "Comment", required: true },
  kind: { type: String, enum: ["comment", "reply"], required: true },
  read: { type: Boolean, default: false },
}, { timestamps: true });
schema.index({ recipient: 1, createdAt: -1, _id: -1 });
schema.index({ recipient: 1, comment: 1 }, { unique: true });
schema.index({ recipient: 1, read: 1 });
export const Notification = model("Notification", schema);
