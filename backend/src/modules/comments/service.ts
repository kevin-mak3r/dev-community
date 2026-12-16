import { HttpError } from "../../http.js";
import { Notification } from "../notifications/model.js";
import { visiblePost } from "../posts/service.js";
import { Comment } from "./model.js";

export async function createComment(postId: string, user: string, body: string, parentId?: string) {
  const post = await visiblePost(postId);
  const parent = parentId ? await Comment.findOne({ _id: parentId, post: postId, hidden: false }) : null;
  if (parentId && !parent) throw new HttpError(404, "Comentario padre inexistente");
  const depth = parent ? parent.depth + 1 : 0;
  if (depth > 5) throw new HttpError(400, "Se alcanzó el límite de respuestas anidadas");
  const comment = await Comment.create({ post: postId, author: user, body, parent: parent?._id, depth });
  const recipient = String(parent?.author ?? post.author);
  if (recipient !== user) {
    await Notification.updateOne({ recipient, comment: comment._id }, {
      $setOnInsert: { recipient, actor: user, post: postId, comment: comment._id, kind: parent ? "reply" : "comment" },
    }, { upsert: true });
  }
  return comment;
}
