import { Router } from "express";
import { saveBookmark, removeBookmark, getSavedPosts } from "./controller.js";

export const bookmarks = Router();
bookmarks.put("/:post/bookmark", saveBookmark);
bookmarks.delete("/:post/bookmark", removeBookmark);
export const savedPosts = Router();
savedPosts.get("/", getSavedPosts);
