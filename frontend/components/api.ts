export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  if (process.env.NEXT_PUBLIC_DEMO === "true") {
    const { simulate } = await import("./demo");
    return structuredClone(simulate(path, method, data)) as T;
  }
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
  const response = await fetch(base + "/api" + path, {
    method,
    credentials: "include",
    ...(data === undefined ? {} : { body: JSON.stringify(data), headers: { "Content-Type": "application/json" } }),
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json();
  if (!response.ok) throw new ApiError(response.status, result.error ?? "No se pudo completar la operación");
  return result as T;
}

export type User = {
  _id: string;
  username: string;
  displayName: string;
  bio: string;
  role: "member" | "moderator" | "admin";
  createdAt?: string;
};

export type Topic = {
  slug: string;
  name: string;
};

export type Snippet = {
  language: string;
  code: string;
};

export type Post = {
  _id: string;
  title: string;
  body: string;
  author: User;
  tags: string[];
  topic: string;
  snippets: Snippet[];
  createdAt: string;
  reactions?: Record<string, number>;
  myReaction?: string;
  bookmarked?: boolean;
};

export type Comment = {
  _id: string;
  body: string;
  author: User;
  depth: number;
  parent?: string;
  createdAt?: string;
};

export type Page<T> = {
  items: T[];
  page: number;
  hasMore: boolean;
};

export function formatDate(value: string | undefined): string {
  if (!value) return "";
  try {
    const d = new Date(value);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Hace un momento";
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays === 1) return "Ayer";
    if (diffDays < 7) return `Hace ${diffDays} días`;

    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    }).format(d);
  } catch {
    return value;
  }
}

export const date = formatDate;
