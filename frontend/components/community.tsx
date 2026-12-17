"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  Check,
  Code2,
  Compass,
  Edit3,
  ExternalLink,
  Flame,
  Globe,
  Hash,
  Heart,
  House,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Share2,
  Shield,
  Sparkles,
  Terminal,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { api, ApiError, formatDate, type Page, type Post, type Topic, type User } from "./api";
import { Discussion } from "./discussion";
import { AuthForm, PostEditor, ProfileEditor } from "./forms";
import {
  Avatar,
  CodeSnippet,
  EmptyState,
  ErrorMessage,
  Pager,
  RoleBadge,
  SkeletonList,
  useAction,
} from "./shared";

// --- VIEW TYPES ---
import { getInitialViewState, type ViewState, type Filters } from "./navigation";
export type { ViewState, Filters } from "./navigation";
type Notice = {
  _id: string;
  actor: User;
  kind: string;
  post: string;
  read: boolean;
  createdAt: string;
};

type Report = {
  pendingAction?: "hidden" | "dismissed";
  _id: string;
  type: string;
  target: string;
  reason: string;
  createdAt: string;
};

type AuditEvent = {
  actorUsername?: string | null;
  _id: string;
  actor: string;
  report: string;
  action: string;
  createdAt: string;
};

export function Community() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: 15_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={client}>
      <Dashboard />
    </QueryClientProvider>
  );
}

const demo = process.env.NEXT_PUBLIC_DEMO === "true";

function Dashboard() {
  const params = useSearchParams();
  const [view, setView] = useState<ViewState>(() => getInitialViewState(params).view);
  const [filters, setFilters] = useState<Filters>(() => getInitialViewState(params).filters);
  const [searchInput, setSearchInput] = useState(() => getInitialViewState(params).filters.q ?? "");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const trigger = document.querySelector<HTMLButtonElement>('[aria-controls="menu-lateral"]');
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.querySelector<HTMLButtonElement>('#menu-lateral button')?.focus();
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("keydown", close);
      trigger?.focus();
    };
  }, [mobileMenuOpen]);

  // Sync state to URL without full reload
  const navigate = (nextView: ViewState, nextFilters?: Filters) => {
    startTransition(() => {
      setView(nextView);
      if (nextFilters !== undefined) {
        setFilters(nextFilters);
        setSearchInput(nextFilters.q ?? "");
      }
      setMobileMenuOpen(false);

      if (typeof window !== "undefined") {
        const params = new URLSearchParams();
        params.set("view", nextView.name);
        if ("id" in nextView) params.set("id", nextView.id);
        if ("username" in nextView) params.set("username", nextView.username);

        const activeFilters = nextFilters !== undefined ? nextFilters : filters;
        if (activeFilters.q) params.set("q", activeFilters.q);
        if (activeFilters.topic) params.set("topic", activeFilters.topic);
        if (activeFilters.tag) params.set("tag", activeFilters.tag);
        if (activeFilters.sort) params.set("sort", activeFilters.sort);

        const newUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.pushState(null, "", newUrl);
        window.scrollTo({ top: 0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    });
  };

  // Listen to browser Back/Forward
  useEffect(() => {
    const handlePopState = () => {
      const state = getInitialViewState();
      setView(state.view);
      setFilters(state.filters);
      setSearchInput(state.filters.q ?? "");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Queries
  const me = useQuery({
    queryKey: ["me"],
    refetchOnWindowFocus: "always",
    queryFn: async () => {
      try {
        return await api<User>("/users/me");
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
  });

  const topics = useQuery({
    queryKey: ["topics"],
    queryFn: () => api<Topic[]>("/topics"),
  });

  const tags = useQuery({
    queryKey: ["tags"],
    queryFn: () => api<{ slug: string }[]>("/tags"),
  });

  const notificationsCount = useQuery({
    queryKey: ["notifications", "count", me.data?._id],
    enabled: Boolean(me.data),
    queryFn: async () => {
      const res = await api<{ unreadCount: number }>("/notifications?page=1");
      return res.unreadCount;
    },
  });

  const user = me.data;
  const logout = useAction(() => {
    navigate({ name: "feed" }, {});
  });

  const showFeed = (nextFilters: Filters = {}) => {
    navigate({ name: "feed" }, nextFilters);
  };

  const openPost = (id: string) => {
    navigate({ name: "post", id });
  };

  const openProfile = (username: string) => {
    navigate({ name: "profile", username });
  };

  const openEdit = (id: string) => {
    navigate({ name: "edit", id });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
      {demo && <div className="demo-note">Demo interactiva · Datos ficticios · Los cambios se pierden al recargar <a href="/">Reiniciar</a></div>}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 flex flex-wrap items-center justify-between gap-2 py-2">
          {/* Left: Mobile hamburger & Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              aria-label="Menú principal" aria-expanded={mobileMenuOpen} aria-controls="menu-lateral"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => showFeed({})}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <Code2 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <span className="sr-only">Ir al inicio</span>
              <div className="hidden sm:block">
                <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                  DevCommunity
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      {demo ? "DEMO" : "DEV"}
                  </span>
                </span>
              </div>
            </button>
          </div>

          {/* Center: Global Search Bar */}
          <div className="min-w-0 flex-1 max-w-xl mx-2 max-sm:order-last max-sm:basis-full max-sm:mx-0">
            <form
              onSubmit={e => {
                e.preventDefault();
                navigate({ name: "search" }, { ...filters, q: searchInput.trim() || undefined, sort: "relevance" });
              }}
              className="relative w-full"
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input name="q" aria-label="Buscar publicaciones"
                type="text"
                placeholder="Buscar temas o código"
                maxLength={120}
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-20 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-200 placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 transition-colors"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      if (view.name === "search") {
                        navigate({ name: "feed" }, { ...filters, q: undefined });
                      }
                    }}
                    className="p-1 rounded text-slate-400 hover:text-slate-300"
                    title="Limpiar búsqueda"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="hidden sm:inline-flex min-h-7 items-center px-2 rounded text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700/60 hover:text-white"
                >
                  Buscar
                </button>
              </div>
            </form>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                {/* Notifications Bell */}
                <button
                  type="button"
                  onClick={() => navigate({ name: "notifications" })}
                  className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
                  aria-label="Ver notificaciones"
                >
                  <Bell className="w-5 h-5" />
                  {(notificationsCount.data ?? 0) > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-pulse" />
                  )}
                </button>

                {/* Create Post Button */}
                <button
                  type="button"
                  aria-label="Publicar" onClick={() => navigate({ name: "create" })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span className="hidden sm:inline">Publicar</span>
                </button>

                {/* Profile Pill */}
                <button
                  type="button"
                  aria-label={"Mi perfil de " + user.displayName.split(" ")[0]} onClick={() => openProfile(user.username)}
                  className="flex items-center gap-2 p-1 pl-1 pr-2.5 rounded-xl hover:bg-slate-800/60 transition-colors border border-transparent hover:border-slate-800"
                >
                  <Avatar
                    username={user.username}
                    name={user.displayName}
                    size="sm"
                    role={user.role}
                  />
                  <span className="hidden md:block text-xs font-semibold text-slate-200">
                    {user.displayName.split(" ")[0]}
                  </span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ name: "login" })}
                  className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: "register" })}
                  className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors shadow-sm"
                >
                  Registrarme
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[205px_minmax(0,1fr)_240px] gap-6 items-start">
          {/* ==================== LEFT SIDEBAR ==================== */}
          <aside id="menu-lateral"
            className={`overflow-y-auto lg:overflow-visible fixed inset-y-0 left-0 z-50 w-64 bg-slate-950/95 border-r border-slate-800 p-6 flex flex-col justify-between backdrop-blur-xl transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 lg:w-auto lg:bg-transparent lg:border-0 lg:p-0 lg:backdrop-blur-none ${
              mobileMenuOpen ? "translate-x-0 shadow-2xl" : "invisible lg:visible -translate-x-full lg:translate-x-0"
            }`}
          >
            <div className="space-y-6">
              {/* Mobile Close Button */}
              <div className="flex items-center justify-between lg:hidden pb-4 border-b border-slate-800">
                <span className="font-bold text-white text-sm">Menú</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Cerrar menú" className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav aria-label="Navegación principal" className="space-y-1">
                <button
                  type="button"
                  onClick={() => showFeed({})}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    view.name === "feed" && !filters.topic && !filters.tag && !filters.q
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                  }`}
                >
                  <House className="w-4 h-4 text-emerald-400" />
                  <span>Feed de la comunidad</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate({ name: "topics" })}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    view.name === "topics"
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                  }`}
                >
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span>Comunidades y temas</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate({ name: "search" })}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    view.name === "search"
                      ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                  }`}
                >
                  <Search className="w-4 h-4 text-indigo-400" />
                  <span>Búsqueda avanzada</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate({ name: "landing" })}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    view.name === "landing"
                      ? "bg-slate-800 text-white border border-slate-700"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                  }`}
                >
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Acerca de la plataforma</span>
                </button>

                {user && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate({ name: "saved" })}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        view.name === "saved"
                          ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                      }`}
                    >
                      <Bookmark className="w-4 h-4 text-cyan-400" />
                      <span>Publicaciones guardadas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate({ name: "notifications" })}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        view.name === "notifications"
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Bell className="w-4 h-4 text-emerald-400" />
                        <span>Notificaciones</span>
                      </div>
                      {(notificationsCount.data ?? 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-slate-950">
                          {notificationsCount.data}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openProfile(user.username)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        view.name === "profile" && "username" in view && view.username === user.username
                          ? "bg-slate-800 text-white border border-slate-700"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                      }`}
                    >
                      <UserRound className="w-4 h-4 text-slate-300" />
                      <span>Mi perfil</span>
                    </button>

                    {user.role !== "member" && (
                      <button
                        type="button"
                        onClick={() => navigate({ name: "admin" })}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                          view.name === "admin"
                            ? "bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm"
                            : "text-amber-400/80 hover:text-amber-300 hover:bg-slate-900/60"
                        }`}
                      >
                        <Shield className="w-4 h-4 text-amber-400" />
                        <span>{user.role === "admin" ? "Panel administrativo" : "Moderación"}</span>
                      </button>
                    )}
                  </>
                )}
              </nav>

              {/* Topics shortcut list */}
              <div className="space-y-2 pt-4 border-t border-slate-800/80">
                <div className="flex items-center justify-between px-3">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Comunidades
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate({ name: "topics" })}
                    className="text-[11px] text-cyan-400 hover:underline"
                  >
                    Ver todas
                  </button>
                </div>

                <div className="space-y-0.5">
                  {topics.data?.slice(0, 5).map(t => (
                    <button
                      key={t.slug}
                      type="button"
                      onClick={() => showFeed({ topic: t.slug })}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
                        filters.topic === t.slug
                          ? "bg-slate-800 text-cyan-300 font-semibold"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                      }`}
                    >
                      <Hash className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* User bottom card / Logout */}
            {user && (
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      username={user.username}
                      name={user.displayName}
                      size="sm"
                      role={user.role}
                    />
                    <div className="truncate flex-1">
                      <p className="text-xs font-bold text-slate-200 truncate">{user.displayName}</p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">@{user.username}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={logout.isPending}
                    onClick={() => demo ? window.location.assign("/") : logout.mutate({ path: "/auth/logout", method: "POST" })}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/30 hover:bg-rose-950/50 border border-rose-900/40 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{demo ? "Reiniciar demo" : "Cerrar sesión"}</span>
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* ==================== CENTER CONTENT ==================== */}
          <main className="min-w-0 space-y-5">
              <nav className="dc-dock" aria-label="Accesos rápidos">
                <button aria-current={view.name==="feed"?"page":undefined} onClick={()=>showFeed({})}><Code2 size={19}/>Inicio</button>
                <button aria-current={view.name==="search"?"page":undefined} onClick={()=>navigate({name:"search"})}><Search size={19}/>Buscar</button>
                <button aria-current={view.name==="saved"?"page":undefined} onClick={()=>navigate({name:user?"saved":"login"})}><Bookmark size={19}/>Guardados</button>
                <button aria-current={view.name==="profile"?"page":undefined} onClick={()=>user?openProfile(user.username):navigate({name:"login"})}><span aria-hidden="true">@</span>Perfil</button>
              </nav>
            <ErrorMessage error={me.error} />

            {/* LANDING PAGE */}
            {view.name === "landing" && (
              <LandingView
                onExplore={() => showFeed({})}
                onRegister={() => navigate({ name: "register" })}
                user={user}
              />
            )}

            {/* FEED VIEW */}
            {view.name === "feed" && (
              <div className="space-y-6">
                <section className="dc-banner">
                  <div className="dc-kicker"><Zap size={15}/> {demo ? "Recorrido de producto" : "Comunidad técnica"}</div>
                  <h1>Feed de la comunidad</h1>
                  <p>{demo ? "Explora un hilo, guarda una idea o publica como Alex." : "Código, preguntas y soluciones de otros desarrolladores."}</p>
                  {demo && <div className="dc-actions">
                    <button onClick={() => openPost("indices")}>Abrir conversación ↗</button>
                    <button onClick={() => openProfile("alex_dev")}>Ver mi perfil</button>
                  </div>}
                  <div className="dc-art" aria-hidden="true"><span>&lt;/&gt;</span></div>
                </section>
                <div className="dc-chips" role="group" aria-label="Temas del feed">
                  <button aria-pressed={!filters.topic} onClick={()=>showFeed({sort:filters.sort})}>Todos</button>
                  {topics.data?.map(t=><button key={t.slug} aria-pressed={filters.topic===t.slug} onClick={()=>showFeed({topic:t.slug,sort:filters.sort})}>{t.name}</button>)}
                </div>
                {/* Filter and Sorting Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Sorting dropdown */}
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
                      Ordenar:
                    </span>
                    <select aria-label="Orden de publicaciones"
                      value={filters.sort ?? "new"}
                      onChange={e => showFeed({ ...filters, sort: e.target.value })}
                      className="max-w-full min-w-0 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs font-medium focus:outline-none focus:border-cyan-500"
                    >
                      <option value="new">Más recientes</option>
                      <option value="old">Más antiguas</option>
                      {filters.q && <option value="relevance">Relevancia</option>}
                    </select>

                    {/* Topic filter */}

                  </div>

                  {/* Active filter badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    {filters.tag && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-cyan-950/60 text-cyan-300 border border-cyan-800/60">
                        #{filters.tag}
                        <button
                          type="button"
                          onClick={() => showFeed({ ...filters, tag: undefined })}
                          className="hover:text-white"
                          title="Quitar etiqueta"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}

                    {filters.topic && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-950/60 text-emerald-300 border border-emerald-800/60">
                        {topics.data?.find(t => t.slug === filters.topic)?.name || filters.topic}
                        <button
                          type="button"
                          onClick={() => showFeed({ ...filters, topic: undefined })}
                          className="hover:text-white"
                          title="Quitar tema"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}

                    {(filters.tag || filters.topic || filters.q) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          showFeed({});
                        }}
                        className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
                      >
                        Limpiar filtros
                      </button>
                    )}
                  </div>
                </div>

                {/* Posts Feed List */}
                <PostList
                  key={JSON.stringify(filters)}
                  path={filters.q ? "/search" : "/posts"}
                  filters={filters}
                  open={openPost}
                  tag={t => showFeed({ ...filters, tag: t })}
                  user={user}
                  openProfile={openProfile}
                  openEdit={openEdit}
                  onCreatePost={() => navigate({ name: user ? "create" : "login" })}
                />
              </div>
            )}

            {/* SEARCH VIEW */}
            {view.name === "search" && (
              <AdvancedSearchView
                filters={filters}
                topics={topics.data ?? []}
                tags={tags.data?.map(t => t.slug) ?? []}
                onSearch={nextFilters => navigate({ name: "search" }, nextFilters)}
                openPost={openPost}
                openProfile={openProfile}
                openEdit={openEdit}
                user={user}
              />
            )}

            {/* AUTH VIEWS */}
            {demo && ["login","register"].includes(view.name) && <button onClick={() => showFeed({})}>Explorar sin credenciales</button>}
            {!demo && view.name === "login" && (
              <AuthForm close={() => showFeed({})} initialRegister={false} />
            )}
            {!demo && view.name === "register" && (
              <AuthForm close={() => showFeed({})} initialRegister={true} />
            )}

            {/* CREATE POST VIEW */}
            {view.name === "create" && user && (
              <PostEditor
                topics={topics.data ?? []}
                open={openPost}
                onCancel={() => showFeed({})}
              />
            )}

            {/* EDIT POST VIEW */}
            {view.name === "edit" && user && (
              <EditPostWrapper
                  viewer={user}
                id={view.id}
                topics={topics.data ?? []}
                open={openPost}
                onCancel={() => openPost(view.id)}
              />
            )}

            {/* POST DETAIL VIEW */}
            {view.name === "post" && (
              <Discussion
                key={view.id}
                id={view.id}
                user={user}
                profile={openProfile}
                filter={t => showFeed({ tag: t })}
                onBack={() => showFeed({})}
                onEdit={p => openEdit(p._id)}
              />
            )}

            {/* PROFILE VIEW */}
            {view.name === "profile" && (
              <ProfileView
                key={view.username}
                username={view.username}
                currentUser={user}
                openPost={openPost}
                openEdit={openEdit}
                tag={t => showFeed({ tag: t })}
                onEditProfile={() => navigate({ name: "edit-profile" })}
              />
            )}

            {/* EDIT PROFILE VIEW */}
            {view.name === "edit-profile" && user && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => openProfile(user.username)}
                  className="text-xs font-semibold text-slate-400 hover:text-white inline-flex items-center gap-1.5"
                >
                  ← Volver a mi perfil
                </button>
                <ProfileEditor user={user} />
              </div>
            )}

            {/* TOPICS DIRECTORY VIEW */}
            {view.name === "topics" && (
              <TopicsDirectoryView
                topics={topics.data ?? []}
                onSelectTopic={slug => showFeed({ topic: slug })}
                user={user}
              />
            )}

            {!me.isPending && !user && ["saved", "notifications", "edit-profile", "admin", "create", "edit"].includes(view.name) && (
              <button type="button" onClick={() => navigate({ name: "login" })}>Inicia sesión para continuar</button>
            )}
            {view.name === "admin" && user?.role === "member" && (
              <p role="status">Esta sección requiere permisos de moderación.</p>
            )}

            {/* SAVED POSTS VIEW */}
            {view.name === "saved" && user && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
                    <Bookmark className="w-6 h-6 text-cyan-400" /> Publicaciones guardadas
                  </h1>
                  <p className="text-sm text-slate-400 mt-1">
                    Colección personal de posts, snippets y recursos que marcaste para consultar luego.
                  </p>
                </div>
                <PostList
                  path="/bookmarks"
                  open={openPost}
                  tag={t => showFeed({ tag: t })}
                  user={user}
                  openProfile={openProfile}
                  openEdit={openEdit}
                  onCreatePost={() => navigate({ name: "create" })}
                />
              </div>
            )}

            {/* NOTIFICATIONS VIEW */}
            {view.name === "notifications" && user && (
              <NotificationsView openPost={openPost} openProfile={openProfile} />
            )}

            {/* ADMIN / MODERATION VIEW */}
            {view.name === "admin" && user && user.role !== "member" && (
              <ModerationDashboard
                admin={user.role === "admin"}
                openPost={openPost}
                openProfile={openProfile}
              />
            )}
          </main>

          {/* ==================== RIGHT SIDEBAR ==================== */}
          <aside className="space-y-6">
            {/* Community Overview Widget */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 shadow-sm">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" /> Sobre DevCommunity
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Plataforma técnica para desarrolladores. Comparte código real, consulta arquitectura y
                debate en comunidad.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                  <span className="block text-base font-extrabold text-white font-mono">
                    {topics.data?.length ?? "—"}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase">Temas</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                  <span className="block text-base font-extrabold text-white font-mono">
                    {tags.data?.length ?? "—"}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase">Etiquetas</span>
                </div>
              </div>
            </div>

            {/* Trending Tags Widget */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" /> Etiquetas activas
                </h3>
                <span className="text-[10px] font-mono text-slate-400">#{tags.data?.length ?? 0}</span>
              </div>

              <ErrorMessage error={tags.error} />
              {tags.isPending && (
                <div className="flex flex-wrap gap-1.5 py-2">
                  <span className="w-16 h-6 rounded-lg skeleton-shimmer" />
                  <span className="w-20 h-6 rounded-lg skeleton-shimmer" />
                  <span className="w-14 h-6 rounded-lg skeleton-shimmer" />
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {tags.data?.map(({ slug }) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => showFeed({ tag: slug })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                      filters.tag === slug
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    #{slug}
                  </button>
                ))}
              </div>
            </div>

            {/* Community Guidelines */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 text-xs text-slate-400 space-y-2">
              <span className="font-semibold text-slate-300 block">Buenas prácticas</span>
              <ul className="space-y-1 list-disc list-inside text-slate-400">
                <li>Publica snippets de código limpios y reproducibles.</li>
                <li>Sé constructivo y cordial en los hilos de debate.</li>
                <li>Evita spam y contenido no relacionado a tecnología.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

// ==================== POST LIST & POST CARD ====================
function PostList({
  path,
  filters,
  open,
  tag,
  user,
  openProfile,
  openEdit,
  onCreatePost,
}: {
  path: string;
  filters?: Filters;
  open: (id: string) => void;
  tag: (name: string) => void;
  user?: User | null;
  openProfile: (username: string) => void;
  openEdit: (id: string) => void;
  onCreatePost?: () => void;
}) {
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page) });
  Object.entries(filters ?? {}).forEach(([k, v]) => {
    if (v) params.set(k, v);
  });
  const route = `${path}?${params.toString()}`;

  const result = useQuery({
    queryKey: ["post-list", route],
    queryFn: () => api<Page<Post>>(route),
  });

  if (result.isPending) {
    return <SkeletonList count={3} />;
  }

  const items = result.data?.items ?? [];

  return (
    <div className="space-y-4">
      <ErrorMessage error={result.error} />

      {items.length === 0 && (
        <EmptyState
          title="No hay publicaciones disponibles"
          description="Aún no hay publicaciones con los filtros seleccionados. Sé el primero en iniciar una conversación técnica."
          actionLabel="Crear publicación"
          onAction={onCreatePost}
        />
      )}

      {items.map(post => (
        <PostCard
          key={post._id}
          post={post}
          open={open}
          tag={tag}
          user={user}
          openProfile={openProfile}
          openEdit={openEdit}
        />
      ))}

      <Pager
        page={page}
        more={Boolean(result.data?.hasMore)}
        change={setPage}
      />
    </div>
  );
}

// Individual Post Card in Feed
function PostCard({
  post,
  open,
  tag,
  user,
  openProfile,
  openEdit,
}: {
  post: Post;
  open: (id: string) => void;
  tag: (t: string) => void;
  user?: User | null;
  openProfile: (username: string) => void;
  openEdit: (id: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const action = useAction();
  const isAuthor = user && (user._id === post.author._id || user.username === post.author.username);
  const canEdit = isAuthor || user?.role === "admin";

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (typeof window !== "undefined") {
        const url = `${window.location.origin}?view=post&id=${post._id}`;
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // fallback
    }
  };

  return (
    <article
      onClick={() => open(post._id)}
      className="dc-post group p-4 sm:p-6 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-slate-700/80 transition-all glow-card cursor-pointer space-y-4"
    >
      {/* Author and Metadata Row */}
      <div className="flex items-center justify-between gap-3">
        <div
          onClick={e => {
            e.stopPropagation();
            openProfile(post.author.username);
          }}
          className="flex items-center gap-3 group/author"
        >
          <Avatar
            username={post.author.username}
            name={post.author.displayName}
            size="md"
            role={post.author.role}
          />
          <div>
            <div className="flex items-center gap-2">
              <button type="button" className="font-bold text-slate-200 group-hover/author:text-cyan-400 text-sm transition-colors" onClick={e=>{e.stopPropagation();openProfile(post.author.username)}}>{post.author.displayName}</button>
              <RoleBadge role={post.author.role} />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
              <span>@{post.author.username}</span>
              <span>•</span>
              <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
            </div>
          </div>
        </div>

        <span
          onClick={e => e.stopPropagation()}
          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
        >
          {post.topic}
        </span>
      </div>

      {/* Post Title */}
      <h2 className="text-lg sm:text-xl font-bold text-white group-hover:text-cyan-300 transition-colors flex items-start justify-between gap-2">
        <button type="button" className="text-left" onClick={e=>{e.stopPropagation();open(post._id)}}>{post.title}</button>
        <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
      </h2>

      {/* Excerpt */}
      <p className="text-slate-300 text-sm leading-relaxed line-clamp-2 font-normal">
        {post.body}
      </p>

      {/* Snippet Preview (if any) */}
      {post.snippets?.length > 0 && (
        <div onClick={e => e.stopPropagation()} className="pt-1">
          <CodeSnippet
            language={post.snippets[0].language}
            code={
              post.snippets[0].code.length > 250
                ? `${post.snippets[0].code.slice(0, 250)}\n// ... (ver más en publicación)`
                : post.snippets[0].code
            }
          />
        </div>
      )}

      {/* Tags row */}
      {post.tags?.length > 0 && (
        <div
          onClick={e => e.stopPropagation()}
          className="flex flex-wrap gap-1.5 pt-1"
        >
          {post.tags.map(t => (
            <button
              key={t}
              type="button"
              onClick={() => tag(t)}
              className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-slate-950 text-slate-400 border border-slate-800 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
            >
              #{t}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Engagement bar */}
      <div
        onClick={e => e.stopPropagation()}
        className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs text-slate-400"
      >
        <div className="flex items-center gap-3">
          {/* Reaction: Like */}
          <button
            type="button"
            disabled={!user || action.isPending}
            onClick={() =>
              action.mutate({
                path: `/posts/${post._id}/reaction`,
                method: post.myReaction === "like" ? "DELETE" : "PUT",
                data: post.myReaction === "like" ? undefined : { kind: "like" },
              })
            }
            className={`inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg transition-colors ${
              post.myReaction === "like"
                ? "text-rose-400 bg-rose-950/40 font-bold"
                : "hover:text-rose-400 hover:bg-slate-800/60"
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                post.myReaction === "like" ? "fill-current text-rose-400" : ""
              }`}
            />
            <span>{post.reactions?.like ?? 0}</span>
          </button>

          {/* Reaction: Insightful */}
          <button
            type="button"
            disabled={!user || action.isPending}
            onClick={() =>
              action.mutate({
                path: `/posts/${post._id}/reaction`,
                method: post.myReaction === "insightful" ? "DELETE" : "PUT",
                data: post.myReaction === "insightful" ? undefined : { kind: "insightful" },
              })
            }
            className={`inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg transition-colors ${
              post.myReaction === "insightful"
                ? "text-amber-400 bg-amber-950/40 font-bold"
                : "hover:text-amber-400 hover:bg-slate-800/60"
            }`}
          >
            <Sparkles
              className={`w-3.5 h-3.5 ${
                post.myReaction === "insightful" ? "fill-current text-amber-400" : ""
              }`}
            />
            <span>{post.reactions?.insightful ?? 0}</span>
          </button>

          {/* Comments count */}
          <button
            type="button"
            onClick={() => open(post._id)}
            className="inline-flex items-center gap-1.5 py-1 px-2 rounded-lg hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Discusión</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => openEdit(post._id)}
              className="inline-flex items-center gap-1 py-1 px-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors"
              title="Editar publicación"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editar</span>
            </button>
          )}

          {user && (
            <button
              type="button"
              disabled={action.isPending}
              onClick={() =>
                action.mutate({
                  path: `/posts/${post._id}/bookmark`,
                  method: post.bookmarked ? "DELETE" : "PUT",
                })
              }
              className={`p-1.5 rounded-lg transition-colors ${
                post.bookmarked
                  ? "text-cyan-400 bg-cyan-950/40"
                  : "hover:text-cyan-400 hover:bg-slate-800/60"
              }`}
              title={post.bookmarked ? "Quitar de guardados" : "Guardar publicación"}
            >
              <Bookmark className={`w-3.5 h-3.5 ${post.bookmarked ? "fill-current" : ""}`} />
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="p-1.5 rounded-lg hover:text-white hover:bg-slate-800/60 transition-colors"
            title="Copiar enlace"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

// ==================== EDIT POST WRAPPER ====================
function EditPostWrapper({
  viewer,
  id,
  topics,
  open,
  onCancel,
}: {
  viewer: User;
  id: string;
  topics: Topic[];
  open: (id: string) => void;
  onCancel: () => void;
}) {
  const query = useQuery({
    queryKey: ["post", id],
    queryFn: () => api<Post>(`/posts/${id}`),
  });

  if (query.isPending) return <SkeletonList count={1} />;
  if (query.error || !query.data) {
    return <ErrorMessage error={query.error ?? new Error("No se pudo cargar la publicación")} />;
  }

  if (viewer.role !== "admin" && viewer.username !== query.data.author.username) {
    return <p role="alert">No tienes permiso para editar esta publicación.</p>;
  }
  return (
    <PostEditor
      topics={topics}
      open={open}
      initialPost={query.data}
      onCancel={onCancel}
    />
  );
}

// ==================== ADVANCED SEARCH VIEW ====================
function AdvancedSearchView({
  filters,
  topics,
  tags,
  onSearch,
  openPost,
  openProfile,
  openEdit,
  user,
}: {
  filters: Filters;
  topics: Topic[];
  tags: string[];
  onSearch: (f: Filters) => void;
  openPost: (id: string) => void;
  openProfile: (u: string) => void;
  openEdit: (id: string) => void;
  user?: User | null;
}) {
  const [queryTerm, setQueryTerm] = useState(filters.q ?? "");
  const [selectedTopic, setSelectedTopic] = useState(filters.topic ?? "");
  const [selectedTag, setSelectedTag] = useState(filters.tag ?? "");
  const [selectedSort, setSelectedSort] = useState(filters.sort ?? "relevance");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      q: queryTerm.trim() || undefined,
      topic: selectedTopic || undefined,
      tag: selectedTag || undefined,
      sort: selectedSort,
    });
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Search className="w-6 h-6 text-indigo-400" /> Búsqueda avanzada
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Encuentra publicaciones por término de búsqueda en texto completo, comunidad, etiquetas y orden.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input name="q" aria-label="Consulta de búsqueda"
              type="text"
              placeholder="Buscar por título, contenido o código..."
              value={queryTerm}
              onChange={e => setQueryTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Comunidad
              </label>
              <select aria-label="Filtrar por tema"
                value={selectedTopic}
                onChange={e => setSelectedTopic(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="">Todas las comunidades</option>
                {topics.map(t => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Etiqueta
              </label>
              <select aria-label="Filtrar por etiqueta"
                value={selectedTag}
                onChange={e => setSelectedTag(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="">Cualquier etiqueta</option>
                {tags.map(t => (
                  <option key={t} value={t}>
                    #{t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Criterio de orden
              </label>
              <select aria-label="Orden de búsqueda"
                value={selectedSort}
                onChange={e => setSelectedSort(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="relevance">Mayor relevancia</option>
                <option value="new">Más recientes</option>
                <option value="old">Más antiguas</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                setQueryTerm("");
                setSelectedTopic("");
                setSelectedTag("");
                setSelectedSort("new");
                onSearch({});
              }}
              className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
            >
              Reiniciar filtros
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors shadow-md"
            >
              <Search className="w-3.5 h-3.5" /> Aplicar búsqueda
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      <PostList
        key={JSON.stringify(filters)}
        path="/search"
        filters={filters}
        open={openPost}
        tag={t => onSearch({ ...filters, tag: t })}
        user={user}
        openProfile={openProfile}
        openEdit={openEdit}
      />
    </div>
  );
}

// ==================== PROFILE VIEW ====================
function ProfileView({
  username,
  currentUser,
  openPost,
  openEdit,
  tag,
  onEditProfile,
}: {
  username: string;
  currentUser?: User | null;
  openPost: (id: string) => void;
  openEdit: (id: string) => void;
  tag: (t: string) => void;
  onEditProfile: () => void;
}) {
  const profileQuery = useQuery({
    queryKey: ["profile", username],
    queryFn: () => api<User>(`/users/${username}`),
  });

  const isSelf = currentUser?.username === username;

  if (profileQuery.isPending) return <SkeletonList count={1} />;
  if (profileQuery.error || !profileQuery.data) {
    return <ErrorMessage error={profileQuery.error ?? new Error("Usuario no encontrado")} />;
  }

  const user = profileQuery.data;

  return (
    <div className="space-y-6">
      {/* Profile Header Banner */}
      <section className="dc-profile relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar username={username} name={user.displayName} size="xl" role={user.role} />
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-white">{user.displayName}</h1>
                <RoleBadge role={user.role} />
              </div>
              <p className="text-sm text-slate-400 font-mono">@{username}</p>
            </div>
          </div>

          {isSelf && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Editar perfil
            </button>
          )}
        </div>

        {user.createdAt && <p className="text-xs text-slate-300">En la comunidad desde {new Date(user.createdAt).toLocaleDateString("es-PE",{month:"long",year:"numeric"})}</p>}
        {/* Bio */}
        {user.bio ? (
          <p className="text-slate-300 text-sm leading-relaxed max-w-2xl whitespace-pre-wrap">
            {user.bio}
          </p>
        ) : (
          <p className="text-slate-400 text-xs italic">
            {isSelf
              ? "Aún no has agregado una biografía. Haz clic en 'Editar perfil' para describirte."
              : "Este usuario no ha agregado una biografía aún."}
          </p>
        )}
      </section>

      {/* Author's Posts Feed */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Code2 className="w-5 h-5 text-emerald-400" />
          Publicaciones de {user.displayName}
        </h2>
        <PostList
          path="/posts"
          filters={{ author: username }}
          open={openPost}
          tag={tag}
          user={currentUser}
          openProfile={() => {}}
          openEdit={openEdit}
        />
      </div>
    </div>
  );
}

// ==================== TOPICS DIRECTORY VIEW ====================
function TopicsDirectoryView({
  topics,
  onSelectTopic,
  user,
}: {
  topics: Topic[];
  onSelectTopic: (slug: string) => void;
  user?: User | null;
}) {
  const createTopicAction = useAction();
  const [newSlug, setNewSlug] = useState("");
  const [newName, setNewName] = useState("");

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    createTopicAction.mutate({
      path: "/topics",
      method: "POST",
      data: { slug: newSlug.trim().toLowerCase(), name: newName.trim() },
    });
    setNewSlug("");
    setNewName("");
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
          <Layers className="w-6 h-6 text-cyan-400" /> Comunidades y temas técnicos
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Explora los diferentes canales especializados según tu tecnología o área de enfoque.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {topics.map(t => (
          <div
            key={t.slug}
            onClick={() => onSelectTopic(t.slug)}
            className="p-6 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 cursor-pointer transition-all glow-card space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-cyan-400">
                <Hash className="w-5 h-5" />
              </div>
              <span className="text-xs text-slate-400 font-mono">#{t.slug}</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{t.name}</h3>
              <p className="text-xs text-slate-400 mt-1">
                Discusiones, snippets y resolución de dudas relacionadas a {t.name.toLowerCase()}.
              </p>
            </div>
            <div className="pt-2 flex items-center justify-between text-xs text-cyan-400 font-semibold">
              <span>Explorar comunidad</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>

      {/* Admin Create Topic Form */}
      {user?.role === "admin" && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-4">
          <h3 className="text-sm font-bold text-amber-300 uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-4 h-4" /> Crear nueva comunidad (Rol Administrador)
          </h3>
          <form onSubmit={handleCreateTopic} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                Slug (identificador URL)
              </label>
              <input aria-label="Slug del tema"
                type="text"
                required
                maxLength={40}
                placeholder="ej. cloud-architecture"
                value={newSlug}
                onChange={e => setNewSlug(e.target.value)}
                pattern="[a-z0-9][a-z0-9\-]{0,39}"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider">
                Nombre público
              </label>
              <input aria-label="Nombre público del tema"
                type="text"
                required
                maxLength={80}
                placeholder="ej. Cloud & Arquitectura"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between pt-2">
              <ErrorMessage error={createTopicAction.error} />
              {createTopicAction.isSuccess && (
                <span className="text-xs text-emerald-400">Comunidad creada con éxito</span>
              )}
              <button
                type="submit"
                disabled={createTopicAction.isPending}
                className="px-4 py-2 rounded-xl font-semibold text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm ml-auto"
              >
                {createTopicAction.isPending ? "Creando..." : "Crear tema"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ==================== NOTIFICATIONS VIEW ====================
function NotificationsView({
  openPost,
  openProfile,
}: {
  openPost: (id: string) => void;
  openProfile: (u: string) => void;
}) {
  const [page, setPage] = useState(1);
  const result = useQuery({
    queryKey: ["notifications", page],
    queryFn: () => api<Page<Notice>>(`/notifications?page=${page}`),
  });

  const action = useAction();
  const items = result.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-emerald-400" /> Notificaciones
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Entérate cuando otros miembros comentan o responden a tus publicaciones.
          </p>
        </div>
      </div>

      <ErrorMessage error={result.error ?? action.error} />
      {result.isPending && <SkeletonList count={2} />}

      {items.length === 0 && !result.isPending && (
        <EmptyState
          title="Sin notificaciones pendientes"
          description="Estás al día. Cuando alguien participe en tus publicaciones o responda a tus comentarios, aparecerá aquí."
        />
      )}

      <div className="space-y-3">
        {items.map(notice => (
          <div
            key={notice._id}
            className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
              notice.read
                ? "bg-slate-900/40 border-slate-800/60 opacity-80"
                : "bg-slate-900 border-emerald-500/30 shadow-md"
            }`}
          >
            <div className="flex items-start gap-3">
              <Avatar
                username={notice.actor.username}
                name={notice.actor.displayName}
                size="sm"
                role={notice.actor.role}
              />
              <div className="space-y-1">
                <p className="text-sm text-slate-200">
                  <button
                    type="button"
                    onClick={() => openProfile(notice.actor.username)}
                    className="font-bold hover:text-cyan-400 transition-colors"
                  >
                    {notice.actor.displayName}
                  </button>{" "}
                  {notice.kind === "reply"
                    ? "respondió a tu comentario en"
                    : "comentó en tu publicación"}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openPost(notice.post)}
                    className="text-xs text-cyan-400 hover:underline font-medium"
                  >
                    Ver discusión →
                  </button>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {formatDate(notice.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {!notice.read && (
              <button
                type="button"
                disabled={action.isPending}
                onClick={() =>
                  action.mutate({
                    path: `/notifications/${notice._id}`,
                    method: "PATCH",
                  })
                }
                className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-300 hover:text-emerald-200 bg-emerald-950/40 hover:bg-emerald-950/60 border border-emerald-800/50 transition-colors"
              >
                Marcar leída
              </button>
            )}
          </div>
        ))}
      </div>

      <Pager
        page={page}
        more={Boolean(result.data?.hasMore)}
        change={setPage}
      />
    </div>
  );
}

// ==================== ADMIN & MODERATION DASHBOARD ====================
function ModerationDashboard({
  admin,
  openPost,
  openProfile,
}: {
  admin: boolean;
  openPost: (id: string) => void;
  openProfile: (u: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<"reports" | "audit">("reports");

  const reports = useQuery({
    queryKey: ["reports", page],
    enabled: tab === "reports",
    queryFn: () => api<Page<Report>>(`/moderation/reports?page=${page}`),
  });

  const audit = useQuery({
    queryKey: ["audit", page],
    enabled: tab === "audit",
    queryFn: () => api<Page<AuditEvent>>(`/moderation/audit?page=${page}`),
  });

  const action = useAction();
  const currentResult = tab === "reports" ? reports : audit;
  const items = currentResult.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-amber-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Shield className="w-6 h-6 text-amber-400" />
              {admin ? "Panel administrativo y gobernanza" : "Panel de moderación"}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Supervisión de contenido reportado, auditoría de resoluciones y administración.
            </p>
          </div>

          {/* Tab selector */}
          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab("reports");
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === "reports"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Reportes abiertos
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("audit");
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === "audit"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Auditoría de acciones
            </button>
          </div>
        </div>
      </div>

      <ErrorMessage error={currentResult.error ?? action.error} />
      {currentResult.isPending && <SkeletonList count={2} />}

      {items.length === 0 && !currentResult.isPending && (
        <EmptyState
          title={tab === "reports" ? "Sin reportes pendientes" : "Sin eventos de auditoría"}
          description={
            tab === "reports"
              ? "No hay reportes abiertos que requieran moderación en este momento."
              : "Aún no se han registrado acciones de moderación en la base de auditoría."
          }
        />
      )}

      {/* Reports tab */}
      {tab === "reports" && (
        <div className="space-y-3">
          {(items as Report[]).map(rep => (
            <div
              key={rep._id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-rose-950/60 text-rose-300 border border-rose-800/60 uppercase">
                  {rep.type}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {formatDate(rep.createdAt)}
                </span>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Motivo:
                </span>
                <p className="text-sm text-slate-200 mt-0.5">{rep.reason}{rep.pendingAction && " · Reintenta la acción pendiente"}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                {rep.type === "post" ? (
                  <button
                    type="button"
                    onClick={() => openPost(rep.target)}
                    className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                  >
                    Ver publicación reportada <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="text-xs font-mono text-slate-400">
                    ID Comentario: {rep.target}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={action.isPending || rep.pendingAction === "hidden"}
                    onClick={() =>
                      action.mutate({
                        path: `/moderation/reports/${rep._id}`,
                        method: "PATCH",
                        data: { action: "dismissed" },
                      })
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                  >
                    Descartar
                  </button>

                  <button
                    type="button"
                    disabled={action.isPending || rep.pendingAction === "dismissed"}
                    onClick={() =>
                      action.mutate({
                        path: `/moderation/reports/${rep._id}`,
                        method: "PATCH",
                        data: { action: "hidden" },
                      })
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 transition-colors"
                  >
                    Ocultar contenido
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Audit tab */}
      {tab === "audit" && (
        <div className="space-y-3">
          {(items as AuditEvent[]).map(ev => (
            <div
              key={ev._id}
              className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${
                      ev.action === "hidden"
                        ? "bg-rose-950/80 text-rose-300 border border-rose-800/60"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {ev.action === "hidden" ? "Contenido Ocultado" : "Reporte Descartado"}
                  </span>
                  <span className="text-xs text-slate-400">
                    por usuario{" "}
                    {ev.actorUsername ? (
                        <button type="button" onClick={() => openProfile(ev.actorUsername!)}
                          className="text-cyan-300 hover:underline font-mono">
                          @{ev.actorUsername}
                        </button>
                      ) : <span className="break-all">{ev.actor}</span>}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono">Reporte Ref: {ev.report}</p>
              </div>

              <span className="text-xs text-slate-400 font-mono">
                {formatDate(ev.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}

      <Pager
        page={page}
        more={Boolean(currentResult.data?.hasMore)}
        change={setPage}
      />
    </div>
  );
}

// ==================== SAAS LANDING PAGE VIEW ====================
function LandingView({
  onExplore,
  onRegister,
  user,
}: {
  onExplore: () => void;
  onRegister: () => void;
  user?: User | null;
}) {
  return (
    <div className="space-y-12 py-4">
      {/* Hero Section */}
      <section className="relative overflow-hidden p-8 sm:p-14 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800 shadow-2xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm animate-pulse">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>La nueva era de colaboración entre desarrolladores</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight max-w-3xl mx-auto">
          Donde el código se convierte en conversación y comunidad.
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          DevCommunity es el espacio definitivo para ingenieros de software, arquitectos y entusiastas
          de la tecnología. Comparte snippets, resuelve retos en hilos anidados y evoluciona tu código.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all"
          >
            Explorar el Feed <ArrowRight className="w-4 h-4" />
          </button>

          {!user && (
            <button
              type="button"
              onClick={onRegister}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm bg-slate-800/80 hover:bg-slate-700/80 text-white border border-slate-700/80 active:scale-95 transition-all"
            >
              Crear cuenta gratuita
            </button>
          )}
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-xl bg-cyan-950/60 border border-cyan-800/50 flex items-center justify-center text-cyan-400">
            <Terminal className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">Snippets multi-lenguaje</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Publica código con resaltado, selector de lenguajes (TypeScript, Rust, Python, Go, SQL) y
            copiado en un clic con terminales visuales.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-950/60 border border-emerald-800/50 flex items-center justify-center text-emerald-400">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">Hilos de debate anidados</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Conversaciones técnicas profundas estructuradas en árboles de respuesta con límites
            seguros y jerarquía clara.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-950/60 border border-indigo-800/50 flex items-center justify-center text-indigo-400">
            <Shield className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">Seguridad y Moderación</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sesiones con cookies HTTP-only revocables, validación estricta Zod en frontend y backend, y
            sistema de reportes con auditoría.
          </p>
        </div>
      </section>
    </div>
  );
}
