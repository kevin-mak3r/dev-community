"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  Shield,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { api } from "./api";

export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : "Se produjo un error inesperado";
  return (
    <div
      role="alert"
      className="flex items-center gap-3 p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-200 text-sm animate-in fade-in duration-200"
    >
      <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
      <span className="flex-1 font-medium">{message}</span>
    </div>
  );
}

export function SuccessMessage({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/50 text-emerald-200 text-sm animate-in fade-in duration-200"
    >
      <Check className="w-5 h-5 text-emerald-400 shrink-0" />
      <span className="flex-1 font-medium">{message}</span>
    </div>
  );
}

// User Avatar with deterministic vibrant gradients
const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-700",
  "from-cyan-500 to-blue-700",
  "from-indigo-500 to-purple-700",
  "from-rose-500 to-pink-700",
  "from-amber-500 to-orange-700",
  "from-violet-500 to-fuchsia-700",
];

export function Avatar({
  name,
  username,
  size = "md",
  role,
}: {
  name?: string;
  username?: string;
  size?: "sm" | "md" | "lg" | "xl";
  role?: string;
}) {
  const label = name?.trim() || username?.trim() || "?";
  const initial = label.charAt(0).toUpperCase();

  // Pick deterministic gradient
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  const gradient = AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];

  const sizeClasses = {
    sm: "w-7 h-7 text-xs font-semibold",
    md: "w-9 h-9 text-sm font-semibold",
    lg: "w-12 h-12 text-base font-bold",
    xl: "w-16 h-16 text-xl font-bold",
  }[size];

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeClasses} rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white shadow-sm ring-1 ring-white/15 select-none`}
        title={name ? `${name} (@${username})` : username}
      >
        {initial}
      </div>
      {role === "admin" && (
        <span
          className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 rounded-full p-0.5 shadow ring-1 ring-slate-900"
          title="Administrador"
        >
          <Shield className="w-2.5 h-2.5 fill-current" />
        </span>
      )}
      {role === "moderator" && (
        <span
          className="absolute -bottom-1 -right-1 bg-cyan-500 text-slate-950 rounded-full p-0.5 shadow ring-1 ring-slate-900"
          title="Moderador"
        >
          <ShieldAlert className="w-2.5 h-2.5 fill-current" />
        </span>
      )}
    </div>
  );
}

// Role Badge
export function RoleBadge({ role }: { role?: string }) {
  if (!role || role === "member") return null;
  if (role === "admin") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
        <Shield className="w-3 h-3 text-amber-400" /> Admin
      </span>
    );
  }
  if (role === "moderator") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
        <ShieldAlert className="w-3 h-3 text-cyan-400" /> Mod
      </span>
    );
  }
  return null;
}

// Code snippet component with syntax presentation, traffic dots and copy button
export function CodeSnippet({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <figure className="code-terminal my-3 shadow-lg">
      <figcaption className="code-terminal-header">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
          </div>
          <span className="text-xs font-mono text-cyan-400 font-medium ml-2 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40">
            {language}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 px-2.5 py-1 rounded-md bg-slate-800/60 hover:bg-slate-700/60 transition-colors border border-slate-700/50"
          aria-label="Copiar código al portapapeles"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </figcaption>
      <pre tabIndex={0} aria-label="Fragmento de código">
        <code>{code}</code>
      </pre>
    </figure>
  );
}

// Skeleton Card for Feed and Post Lists
export function SkeletonPost() {
  return (
    <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4 glow-card">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl skeleton-shimmer shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="w-32 h-4 rounded skeleton-shimmer" />
          <div className="w-20 h-3 rounded skeleton-shimmer" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="w-3/4 h-5 rounded skeleton-shimmer" />
        <div className="w-full h-4 rounded skeleton-shimmer" />
        <div className="w-4/5 h-4 rounded skeleton-shimmer" />
      </div>
      <div className="flex gap-2 pt-2">
        <div className="w-16 h-6 rounded-lg skeleton-shimmer" />
        <div className="w-20 h-6 rounded-lg skeleton-shimmer" />
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonPost key={i} />
      ))}
    </div>
  );
}

// Rich Empty State
export function EmptyState({
  title = "No se encontraron publicaciones",
  description = "Prueba a cambiar tus términos de búsqueda o explorar otros temas.",
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/60 my-4 space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-center text-slate-400 shadow-inner">
        <Inbox className="w-7 h-7 text-slate-400" />
      </div>
      <div className="space-y-1 max-w-sm">
        <h3 className="text-base font-semibold text-slate-200">{title}</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-md hover:shadow-emerald-500/20 active:scale-95"
        >
          <Sparkles className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// Pager
export function Pager({
  page,
  more,
  change,
}: {
  page: number;
  more: boolean;
  change: (page: number) => void;
}) {
  if (page === 1 && !more) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-6 pb-2">
      <button
        aria-label="Página anterior"
        disabled={page === 1}
        onClick={() => change(page - 1)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
      >
        <ChevronLeft className="w-4 h-4" /> Anterior
      </button>
      <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/60 border border-slate-700/50 text-slate-300 font-mono">
        Pág. {page}
      </span>
      <button
        aria-label="Página siguiente"
        disabled={!more}
        onClick={() => change(page + 1)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
      >
        Siguiente <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

type ActionRequest = { path: string; method: string; data?: unknown };

export function useAction<T = void>(onSuccess?: (value: T) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method, data }: ActionRequest) => api<T>(path, method, data),
    gcTime: 0,
    onSuccess: async (value, { path }) => {
      onSuccess?.(value);
      if (path === "/auth/login" || path === "/auth/logout") {
        await client.resetQueries();
        return;
      }
      await client.invalidateQueries();
    },
  });
}
