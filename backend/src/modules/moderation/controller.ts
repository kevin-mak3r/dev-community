import type { RequestHandler } from "express";
import { reportInput, resolutionInput } from "./validators.js";
import { actor, HttpError, id, moderator, pagination } from "../../http.js";
import { Comment } from "../comments/model.js";
import { Post } from "../posts/model.js";
import { AuditEvent, Report } from "./model.js";

export const createReport: RequestHandler = async (req, res) => {
  const reporter = actor(req).id;
  const input = reportInput.parse(req.body);
  const target = input.type === "post"
    ? await Post.exists({ _id: input.target, hidden: false })
    : await Comment.findOne({ _id: input.target, hidden: false }).select("post");
  if (!target || (input.type === "comment" && "post" in target && !await Post.exists({ _id: target.post, hidden: false }))) {
    throw new HttpError(404, "Contenido inexistente");
  }
  const report = await Report.create({ ...input, reporter });
  res.status(201).json({ id: report.id });
};

export const getReports: RequestHandler = async (req, res) => {
  moderator(req);
  const { page = 1 } = pagination.parse(req.query);
  const reports = await Report.find({ status: "open" }).sort({ createdAt: 1, _id: 1 })
    .skip((page - 1) * 20).limit(21).lean();
  res.json({ items: reports.slice(0, 20), page, hasMore: reports.length > 20 });
};

export const getAudit: RequestHandler = async (req, res) => {
  moderator(req);
  const { page = 1 } = pagination.parse(req.query);
  const items = await AuditEvent.find().sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(21).lean();
  res.json({ items: items.slice(0, 20), page, hasMore: items.length > 20 });
};

export const resolveReport: RequestHandler = async (req, res) => {
  const user = moderator(req);
  const reportId = id.parse(req.params.id);
  const { action } = resolutionInput.parse(req.body);
  const report = await Report.findOneAndUpdate({ _id: reportId, status: "open" }, {
    $set: { status: action, resolvedBy: user.id },
  }, { returnDocument: "after" });
  const resolved = report ?? await Report.findOne({ _id: reportId, status: action, resolvedBy: user.id });
  if (!resolved) throw new HttpError(409, "El reporte ya fue resuelto o no existe");
  if (action === "hidden") {
    if (resolved.type === "post") await Post.updateOne({ _id: resolved.target }, { $set: { hidden: true } });
    else await Comment.updateOne({ _id: resolved.target }, { $set: { hidden: true } });
  }
  await AuditEvent.updateOne({ report: reportId }, { $setOnInsert: { actor: user.id, report: reportId, action } }, { upsert: true });
  res.sendStatus(204);
};
