"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  Edit3,
  Flag,
  Heart,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
} from "lucide-react";
import { api, formatDate, type Comment, type Page, type Post, type User } from "./api";
import {
  Avatar,
  CodeSnippet,
  ErrorMessage,
  Pager,
  RoleBadge,
  SkeletonList,
  SuccessMessage,
  useAction,
} from "./shared";

// --- REPORT DIALOG / CONTROL ---
function ReportControl({
  target,
  type,
}: {
  target: string;
  type: "post" | "comment";
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const action = useAction(() => {
    setReason("");
    setOpen(false);
  });

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-400 py-1 px-2 rounded-lg hover:bg-slate-800/60 transition-colors"
        aria-label="Reportar contenido" title="Reportar contenido"
      >
        <Flag className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Reportar</span>
      </button>

      {open && (
        <div className="absolute right-0 bottom-full mb-2 w-72 p-4 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl z-30 animate-in fade-in zoom-in-95 duration-150">
          <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2">
            Reportar {type === "post" ? "publicación" : "comentario"}
          </h4>
          <form
            onSubmit={e => {
              e.preventDefault();
              action.mutate({
                path: "/moderation/reports",
                method: "POST",
                data: { target, type, reason },
              });
            }}
            className="space-y-3"
          >
            <textarea
              required
              rows={3}
              maxLength={500}
              placeholder="Explica el motivo del reporte (spam, ofensivo, etc.)..."
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-rose-500/80 resize-none"
            />
            <ErrorMessage error={action.error} />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!reason.trim() || action.isPending}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 disabled:opacity-50"
              >
                {action.isPending ? "Enviando..." : "Enviar reporte"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// --- COMMENT FORM ---
function CommentForm({
  post,
  parent,
  onCancel,
}: {
  post: string;
  parent?: string;
  onCancel?: () => void;
}) {
  const [body, setBody] = useState("");
  const action = useAction(() => {
    setBody("");
    onCancel?.();
  });

  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        action.mutate({
          path: `/posts/${post}/comments`,
          method: "POST",
          data: { body, parent },
        });
      }}
      className="space-y-3 pt-2"
    >
      <div className="relative">
        <textarea
          required
          maxLength={4000}
          rows={parent ? 3 : 4}
          value={body}
          onChange={e => setBody(e.target.value)}
          placeholder={
            parent
              ? "Escribe tu respuesta respetuosa y fundamentada..."
              : "Comparte tu perspectiva técnica o aporta una solución..."
          }
          className="w-full p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm leading-relaxed focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 resize-y"
        />
      </div>

      <ErrorMessage error={action.error} />

      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={!body.trim() || action.isPending}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-md shadow-emerald-500/20 active:scale-95 disabled:opacity-40 transition-all"
        >
          <Send className="w-3.5 h-3.5" />
          {action.isPending ? "Publicando..." : parent ? "Responder" : "Publicar comentario"}
        </button>
      </div>
    </form>
  );
}

// --- COMMENT ROW & NESTED LIST ---
function CommentRow({
  post,
  comment,
  user,
  profile,
}: {
  post: string;
  comment: Comment;
  user?: User | null;
  profile: (username: string) => void;
}) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Avatar
            username={comment.author.username}
            name={comment.author.displayName}
            size="sm"
            role={comment.author.role}
          />
          <div>
            <button
              type="button"
              onClick={() => profile(comment.author.username)}
              className="text-xs font-bold text-slate-200 hover:text-cyan-400 transition-colors flex items-center gap-1.5"
            >
              {comment.author.displayName}
              <RoleBadge role={comment.author.role} />
            </button>
            <span className="text-[11px] text-slate-400">@{comment.author.username}</span>
          </div>
        </div>

        {comment.createdAt && (
          <span className="text-[11px] text-slate-400 font-mono">
            {formatDate(comment.createdAt)}
          </span>
        )}
      </div>

      {/* Body */}
      <p className="text-slate-300 text-sm whitespace-pre-wrap leading-relaxed pl-1">
        {comment.body}
      </p>

      {/* Actions */}
      <div className="flex items-center justify-between pt-1 border-t border-slate-800/40">
        <div className="flex items-center gap-2">
          {comment.depth < 5 && user && (
            <button
              type="button"
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 py-1 px-2 rounded-lg hover:bg-slate-800/50 transition-colors"
            >
              <CornerDownRight className="w-3.5 h-3.5" /> Responder
            </button>
          )}

          {comment.depth < 5 && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 py-1 px-2 rounded-lg hover:bg-slate-800/50 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {expanded ? (
                <>
                  Ocultar respuestas <ChevronUp className="w-3 h-3" />
                </>
              ) : (
                <>
                  Ver respuestas <ChevronDown className="w-3 h-3" />
                </>
              )}
            </button>
          )}
        </div>

        {user && <ReportControl target={comment._id} type="comment" />}
      </div>

      {/* Reply Form */}
      {showReplyForm && (
        <div className="pl-4 pt-2 border-l-2 border-cyan-500/30">
          <CommentForm
            post={post}
            parent={comment._id}
            onCancel={() => setShowReplyForm(false)}
          />
        </div>
      )}

      {/* Nested Comments */}
      {expanded && (
        <div className="pl-4 pt-2 border-l-2 border-slate-800 space-y-3">
          <CommentList post={post} parent={comment._id} user={user} profile={profile} />
        </div>
      )}
    </article>
  );
}

function CommentList({
  post,
  parent,
  user,
  profile,
}: {
  post: string;
  parent?: string;
  user?: User | null;
  profile: (username: string) => void;
}) {
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page) });
  if (parent) params.set("parent", parent);

  const commentsQuery = useQuery({
    queryKey: ["comments", post, parent, page],
    queryFn: () => api<Page<Comment>>(`/posts/${post}/comments?${params}`),
  });

  if (commentsQuery.isPending) {
    return (
      <div className="py-4 space-y-2">
        <div className="h-16 rounded-xl skeleton-shimmer" />
        <div className="h-16 rounded-xl skeleton-shimmer" />
      </div>
    );
  }

  const items = commentsQuery.data?.items ?? [];

  return (
    <div className="space-y-3">
      <ErrorMessage error={commentsQuery.error} />
      {items.length === 0 && (
        <p className="text-xs text-slate-400 py-2 italic">
          {parent ? "No hay respuestas aún." : "No hay comentarios todavía. ¡Sé el primero en participar!"}
        </p>
      )}
      {items.map(comment => (
        <CommentRow
          key={comment._id}
          post={post}
          comment={comment}
          user={user}
          profile={profile}
        />
      ))}
      <Pager
        page={page}
        more={Boolean(commentsQuery.data?.hasMore)}
        change={setPage}
      />
    </div>
  );
}

// --- MAIN DISCUSSION COMPONENT ---
export function Discussion({
  id,
  user,
  profile,
  filter,
  onBack,
  onEdit,
}: {
  id: string;
  user?: User | null;
  profile: (username: string) => void;
  filter: (tag: string) => void;
  onBack?: () => void;
  onEdit?: (post: Post) => void;
}) {
  const [shareToast, setShareToast] = useState(false);
  const path = `/posts/${id}`;
  const query = useQuery({
    queryKey: ["post", id, user?._id],
    queryFn: () => api<Post>(path),
  });

  const action = useAction();
  const post = query.data;

  const handleShare = async () => {
    try {
      if (typeof window !== "undefined") {
        await navigator.clipboard.writeText(window.location.href);
        setShareToast(true);
        setTimeout(() => setShareToast(false), 2500);
      }
    } catch {
      // fallback
    }
  };

  if (query.isPending) {
    return <SkeletonList count={2} />;
  }

  if (!post) {
    return (
      <div className="p-8 text-center space-y-4">
        <ErrorMessage error={query.error ?? new Error("Publicación no encontrada")} />
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al feed
          </button>
        )}
      </div>
    );
  }

  const isAuthor = user && (user._id === post.author._id || user.username === post.author.username);
  const canEdit = isAuthor || user?.role === "admin";

  return (
    <div className="space-y-6">
      {/* Navigation bar / Breadcrumbs */}
      <div className="flex items-center justify-between">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white py-1.5 px-3 rounded-xl bg-slate-900 border border-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Volver al feed
          </button>
        )}

        <div className="flex items-center gap-2">
          {canEdit && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(post)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 py-1.5 px-3 rounded-xl bg-cyan-950/60 border border-cyan-800/60 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar publicación
            </button>
          )}
        </div>
      </div>

      {/* Main Post Card */}
      <article className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-800/90 shadow-xl space-y-6">
        {/* Post Metadata Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => profile(post.author.username)}
              className="text-left"
            >
              <Avatar
                username={post.author.username}
                name={post.author.displayName}
                size="md"
                role={post.author.role}
              />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => profile(post.author.username)}
                  className="font-bold text-slate-100 hover:text-cyan-400 text-sm transition-colors"
                >
                  {post.author.displayName}
                </button>
                <RoleBadge role={post.author.role} />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                <span>@{post.author.username}</span>
                <span>•</span>
                <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
              </div>
            </div>
          </div>

          <span className="px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            {post.topic}
          </span>
        </div>

        {/* Post Title */}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
          {post.title}
        </h1>

        {/* Post Body */}
        <div className="text-slate-200 text-base leading-relaxed whitespace-pre-wrap font-normal">
          {post.body}
        </div>

        {/* Code Snippets */}
        {post.snippets?.length > 0 && (
          <div className="space-y-4 pt-2">
            {post.snippets.map((snip, idx) => (
              <CodeSnippet key={idx} language={snip.language} code={snip.code} />
            ))}
          </div>
        )}

        {/* Tags */}
        {post.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {post.tags.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => filter(tag)}
                className="px-3 py-1 rounded-lg text-xs font-mono font-medium bg-slate-950 text-slate-300 border border-slate-800 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Reaction Bar & Engagement Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          <div className="flex items-center gap-2">
            {/* Like */}
            <button
              type="button"
              disabled={!user || action.isPending}
              aria-pressed={post.myReaction === "like"}
              onClick={() =>
                action.mutate({
                  path: `${path}/reaction`,
                  method: post.myReaction === "like" ? "DELETE" : "PUT",
                  data: post.myReaction === "like" ? undefined : { kind: "like" },
                })
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                post.myReaction === "like"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm shadow-rose-500/10"
                  : "bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-slate-700"
              } disabled:opacity-40`}
            >
              <Heart
                className={`w-4 h-4 ${post.myReaction === "like" ? "fill-rose-400 text-rose-400" : ""}`}
              />
              <span>Me gusta</span>
              <span className="font-mono ml-0.5">{post.reactions?.like ?? 0}</span>
            </button>

            {/* Insightful */}
            <button
              type="button"
              disabled={!user || action.isPending}
              aria-pressed={post.myReaction === "insightful"}
              onClick={() =>
                action.mutate({
                  path: `${path}/reaction`,
                  method: post.myReaction === "insightful" ? "DELETE" : "PUT",
                  data: post.myReaction === "insightful" ? undefined : { kind: "insightful" },
                })
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                post.myReaction === "insightful"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10"
                  : "bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-amber-400 hover:border-slate-700"
              } disabled:opacity-40`}
            >
              <Sparkles
                className={`w-4 h-4 ${
                  post.myReaction === "insightful" ? "fill-amber-400 text-amber-400" : ""
                }`}
              />
              <span>Útil</span>
              <span className="font-mono ml-0.5">{post.reactions?.insightful ?? 0}</span>
            </button>

            {/* Bookmark */}
            {user && (
              <button
                type="button"
                disabled={action.isPending}
                aria-label={post.bookmarked ? "Quitar de guardados" : "Guardar publicación"}
                  aria-pressed={!!post.bookmarked}
                onClick={() =>
                  action.mutate({
                    path: `${path}/bookmark`,
                    method: post.bookmarked ? "DELETE" : "PUT",
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  post.bookmarked
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : "bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-slate-700"
                } disabled:opacity-40`}
              >
                <Bookmark
                  className={`w-4 h-4 ${post.bookmarked ? "fill-cyan-400 text-cyan-400" : ""}`}
                />
                <span className="hidden sm:inline">
                  {post.bookmarked ? "Guardado" : "Guardar"}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Share */}
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-slate-100 bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition-colors"
              title="Copiar enlace de publicación"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Compartir</span>
            </button>

            {user && <ReportControl target={id} type="post" />}
          </div>
        </div>

        {shareToast && <SuccessMessage message="Enlace copiado al portapapeles" />}
        <ErrorMessage error={action.error} />
      </article>

      {/* Discussion / Comments Section */}
      <section className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-800/90 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-cyan-400" />
            Conversación y aportes técnicos
          </h2>
        </div>

        {user ? (
          <div className="space-y-2">
            <CommentForm post={id} />
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-center space-y-2">
            <p className="text-sm text-slate-400">
              Inicia sesión o crea una cuenta para participar en esta discusión.
            </p>
          </div>
        )}

        <div className="pt-4">
          <CommentList post={id} user={user} profile={profile} />
        </div>
      </section>
    </div>
  );
}
