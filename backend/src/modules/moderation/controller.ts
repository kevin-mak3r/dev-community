import { User } from "../users/model.js";
import { resolve } from "./service.js";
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
  const rows = items.slice(0, 20);
  const actors = await User.find({ _id: { $in: rows.map(row => row.actor) } }).select("username").lean();
  const names = new Map(actors.map(user => [String(user._id), user.username]));
  res.json({
    items: rows.map(row => ({ ...row, actorUsername: names.get(String(row.actor)) ?? null })),
    page, hasMore: items.length > 20
  });
};

export const resolveReport: RequestHandler = async (req, res) => {
  const user = moderator(req);
  const reportId = id.parse(req.params.id);
  const { action } = resolutionInput.parse(req.body);
  await resolve(reportId, action, user.id);
  res.sendStatus(204);
};
