import { HttpError } from "../../http.js";
import { Post } from "../posts/model.js";
import { Comment } from "../comments/model.js";
import { AuditEvent, Report } from "./model.js";

export async function resolve(reportId: string, action: "hidden" | "dismissed", actor: string) {
  // Reservar una sola decisión sin sacar el reporte de la cola hasta completar sus efectos.
  const claimed = await Report.findOneAndUpdate(
    { _id: reportId, status: "open", pendingAction: { $exists: false } },
    { $set: { pendingAction: action, resolvedBy: actor } }, { returnDocument: "after" }
  );
  const report = claimed ?? await Report.findOne({ _id: reportId, $or: [
    { status: "open", pendingAction: action }, { status: action, resolvedBy: actor },
  ] });
  if (!report?.resolvedBy) throw new HttpError(409, "Decisión incompatible o reporte inexistente");
  if (action === "hidden") {
    const filter = { _id: report.target };
    const change = { $set: { hidden: true } };
    const result = report.type === "post" ? await Post.updateOne(filter, change) : await Comment.updateOne(filter, change);
    if (!result.matchedCount) throw new HttpError(409, "Contenido inexistente");
  }
  await AuditEvent.updateOne({ report: reportId }, {
    $setOnInsert: { actor: report.resolvedBy, report: reportId, action }
  }, { upsert: true });
  await Report.updateOne({ _id: reportId, status: "open", pendingAction: action },
    { $set: { status: action }, $unset: { pendingAction: 1 } });
}
