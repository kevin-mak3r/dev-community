import type { RequestHandler } from "express";
import { actor, HttpError, id, pagination } from "../../http.js";
import { Notification } from "./model.js";

export const getNotifications: RequestHandler = async (req, res) => {
  const recipient = actor(req).id;
  const { page = 1 } = pagination.parse(req.query);
  const [items, unreadCount] = await Promise.all([
    Notification.find({ recipient }).sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * 20).limit(21).populate("actor", "username displayName").lean(),
    Notification.countDocuments({ recipient, read: false }),
  ]);
  res.json({ unreadCount, items: items.slice(0, 20), page, hasMore: items.length > 20 });
};

export const markRead: RequestHandler = async (req, res) => {
  const result = await Notification.updateOne({ _id: id.parse(req.params.id), recipient: actor(req).id }, { $set: { read: true } });
  if (!result.matchedCount) throw new HttpError(404, "Notificación inexistente");
  res.sendStatus(204);
};
