import mongoose from "mongoose";
import { Session } from "./modules/auth/model.js";
import { Bookmark } from "./modules/bookmarks/model.js";
import { Comment } from "./modules/comments/model.js";
import { AuditEvent, Report } from "./modules/moderation/model.js";
import { Notification } from "./modules/notifications/model.js";
import { Post } from "./modules/posts/model.js";
import { Reaction } from "./modules/reactions/model.js";
import { Tag } from "./modules/tags/model.js";
import { Topic } from "./modules/topics/model.js";
import { User } from "./modules/users/model.js";

export async function connectDatabase(uri: string) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Session, Bookmark, Comment, AuditEvent, Report, Notification, Post, Reaction, Tag, Topic, User]
    .map(model => model.init()));
}

export async function seedTopics() {
  await Topic.bulkWrite([
    { slug: "general", name: "General" },
    { slug: "frontend", name: "Frontend" },
    { slug: "backend", name: "Backend" },
    { slug: "bases-de-datos", name: "Bases de datos" },
  ].map(topic => ({ updateOne: { filter: { slug: topic.slug }, update: { $setOnInsert: topic }, upsert: true } })));
}
