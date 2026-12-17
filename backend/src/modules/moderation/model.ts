import { model, Schema } from "mongoose";
const report = new Schema({
  reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
  target: { type: Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ["post", "comment"], required: true },
  reason: { type: String, maxlength: 500, required: true },
  status: { type: String, enum: ["open", "dismissed", "hidden"], default: "open" },
  pendingAction: { type: String, enum: ["dismissed", "hidden"] },
  resolvedBy: { type: Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
report.index({ reporter: 1, target: 1, type: 1 }, { unique: true });
report.index({ status: 1, createdAt: 1 });
export const Report = model("Report", report);
export const AuditEvent = model("AuditEvent", new Schema({
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  report: { type: Schema.Types.ObjectId, ref: "Report", required: true, unique: true },
  action: { type: String, enum: ["dismissed", "hidden"], required: true },
}, { timestamps: true }));
