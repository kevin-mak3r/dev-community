"use client";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AtSign,
  Code2,
  Eye,
  FileCode,
  Lock,
  Mail,
  Plus,
  Save,
  Send,
  Sparkles,
  Tag,
  User,
  X,
} from "lucide-react";
import type { Post, Topic, User as UserType } from "./api";
import { CodeSnippet, ErrorMessage, SuccessMessage, useAction } from "./shared";

// Supported languages for snippets
const CODE_LANGUAGES = [
  "typescript",
  "javascript",
  "tsx",
  "jsx",
  "python",
  "rust",
  "go",
  "sql",
  "dockerfile",
  "bash",
  "css",
  "html",
  "json",
  "yaml",
];

// --- AUTH FORM ---
// No generar funciones dinámicas bajo la política de scripts de la demo.
z.config({ jitless: true });

const authSchema = z.object({
  email: z.string().email("Escribe un correo electrónico válido"),
  password: z.string().min(12, "La contraseña debe tener al menos 12 caracteres").max(128),
  username: z.string().optional(),
  displayName: z.string().optional(),
});

type AuthValues = z.infer<typeof authSchema>;

export function AuthForm({
  close,
  initialRegister = false,
}: {
  close: () => void;
  initialRegister?: boolean;
}) {
  const [isRegister, setIsRegister] = useState(initialRegister);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  const form = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: "",
      password: "",
      username: "",
      displayName: "",
    },
  });

  const loginAction = useAction(() => {
    close();
  });

  const registerAction = useAction(() => {
    setSuccessInfo("¡Cuenta creada exitosamente! Ya puedes iniciar sesión.");
    setIsRegister(false);
  });

  const currentAction = isRegister ? registerAction : loginAction;

  const onSubmit = form.handleSubmit(values => {
    setSuccessInfo(null);
    if (isRegister) {
      if (values.username === "me" || !values.username?.match(/^[a-z0-9][a-z0-9_-]{0,39}$/)) {
        form.setError("username", {
          message: "Usa de 1 a 40 caracteres (a-z, 0-9, - o _). Empieza con letra o número. «me» está reservado.",
        });
        return;
      }
      if (!values.displayName?.trim()) {
        form.setError("displayName", { message: "Ingresa tu nombre visible" });
        return;
      }
      registerAction.mutate({
        path: "/auth/register",
        method: "POST",
        data: {
          email: values.email,
          password: values.password,
          username: values.username,
          displayName: values.displayName,
        },
      });
    } else {
      loginAction.mutate({
        path: "/auth/login",
        method: "POST",
        data: {
          email: values.email,
          password: values.password,
        },
      });
    }
  });

  return (
    <div className="max-w-md mx-auto w-full p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl backdrop-blur-xl">
      <div className="text-center mb-8">
        <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20">
          <Code2 className="w-6 h-6 stroke-[2.5]" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          {isRegister ? "Únete a DevCommunity" : "Bienvenido de vuelta"}
        </h2>
        <p className="text-sm text-slate-400 mt-1.5">
          {isRegister
            ? "Crea tu cuenta para compartir código y participar en debates"
            : "Accede con tus credenciales para continuar"}
        </p>
      </div>

      <SuccessMessage message={successInfo} />

      <form onSubmit={onSubmit} className="space-y-4">
        {isRegister && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Nombre visible
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input aria-label="Nombre visible"
                  type="text"
                  placeholder="Ej. Ana García"
                  autoComplete="name"
                  {...form.register("displayName")}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 transition-colors"
                />
              </div>
              {form.formState.errors.displayName && (
                <p className="text-xs text-rose-400 mt-1">{form.formState.errors.displayName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
                Nombre de usuario
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input aria-label="Nombre de usuario"
                  type="text"
                  placeholder="ej. anadev"
                  autoComplete="username"
                  {...form.register("username")}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm font-mono focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 transition-colors"
                />
              </div>
              {form.formState.errors.username && (
                <p className="text-xs text-rose-400 mt-1">{form.formState.errors.username.message}</p>
              )}
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Correo electrónico
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input aria-label="Correo electrónico"
              type="email"
              placeholder="tu@correo.com"
              autoComplete="email"
              {...form.register("email")}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 transition-colors"
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-xs text-rose-400 mt-1">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Contraseña (mínimo 12 caracteres)
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input aria-label="Contraseña"
              type="password"
              placeholder="••••••••••••"
              autoComplete={isRegister ? "new-password" : "current-password"}
              {...form.register("password")}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/80 transition-colors"
            />
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-rose-400 mt-1">{form.formState.errors.password.message}</p>
          )}
        </div>

        <ErrorMessage error={currentAction.error} />

        <button
          type="submit"
          disabled={currentAction.isPending}
          className="w-full py-3 px-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {currentAction.isPending
            ? "Procesando..."
            : isRegister
            ? "Registrarme"
            : "Iniciar sesión"}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-800/80 text-center">
        <button
          type="button"
          onClick={() => {
            form.clearErrors();
            setSuccessInfo(null);
            setIsRegister(!isRegister);
          }}
          className="text-xs text-slate-400 hover:text-cyan-400 transition-colors"
        >
          {isRegister ? "¿Ya tienes una cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate aquí"}
        </button>
      </div>
    </div>
  );
}

// --- POST EDITOR (CREATE OR EDIT) ---
const editorSchema = z.object({
  title: z.string().trim().min(3, "El título debe tener al menos 3 caracteres").max(160),
  body: z.string().trim().min(5, "El contenido debe tener al menos 5 caracteres").max(12000),
  topic: z.string().min(1, "Debes seleccionar un tema"),
  tags: z.string().refine(value => {
    const tags = value.split(",").map(tag => tag.trim()).filter(Boolean);
    return tags.length <= 8 && tags.every(tag => /^[a-z0-9][a-z0-9-]{0,39}$/i.test(tag));
  }, "Usa hasta 8 etiquetas separadas por comas (letras, números y guiones)"),
  snippets: z
    .array(
      z.object({
        language: z.string().trim().min(1, "Indica el lenguaje").max(40),
        code: z.string().min(1, "El código no puede estar vacío").max(8000),
      })
    )
    .max(4, "Máximo 4 fragmentos de código"),
});

type EditorValues = z.infer<typeof editorSchema>;

export function PostEditor({
  topics,
  open,
  initialPost,
  onCancel,
}: {
  topics: Topic[];
  open: (id: string) => void;
  initialPost?: Post;
  onCancel?: () => void;
}) {
  const isEditing = Boolean(initialPost);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  const form = useForm<EditorValues>({
    resolver: zodResolver(editorSchema),
    defaultValues: {
      title: initialPost?.title ?? "",
      body: initialPost?.body ?? "",
      topic: initialPost?.topic ?? (topics[0]?.slug ?? ""),
      tags: initialPost?.tags?.join(", ") ?? "",
      snippets: initialPost?.snippets ?? [],
    },
  });

  const fields = useFieldArray({ control: form.control, name: "snippets" });

  const saveAction = useAction<{ id: string }>(result => {
    open(result.id);
  });

  const currentValues = form.watch();

  const onSubmit = form.handleSubmit(values => {
    const formattedTags = values.tags
      .split(",")
      .map(t => t.trim().toLowerCase())
      .filter(Boolean);

    const payload = {
      title: values.title,
      body: values.body,
      topic: values.topic,
      tags: formattedTags,
      snippets: values.snippets,
    };

    if (isEditing && initialPost) {
      saveAction.mutate({
        path: `/posts/${initialPost._id}`,
        method: "PUT",
        data: payload,
      });
    } else {
      saveAction.mutate({
        path: "/posts",
        method: "POST",
        data: payload,
      });
    }
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-emerald-400" />
            {isEditing ? "Editar publicación" : "Nueva publicación"}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {isEditing
              ? "Actualiza el contenido, fragmentos y etiquetas de tu publicación."
              : "Comparte tus experiencias técnicas, código o dudas con la comunidad."}
          </p>
        </div>

        {/* Tab switcher: Edit vs Preview */}
        <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "edit"
                ? "bg-slate-800 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "preview"
                ? "bg-slate-800 text-cyan-300 shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Vista previa
          </button>
        </div>
      </div>

      <ErrorMessage error={saveAction.error} />

      {activeTab === "preview" ? (
        /* Preview mode */
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {topics.find(t => t.slug === currentValues.topic)?.name || currentValues.topic}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white">
            {currentValues.title || "(Sin título)"}
          </h2>
          <div className="text-slate-300 whitespace-pre-wrap leading-relaxed text-sm">
            {currentValues.body || "(Sin contenido todavía)"}
          </div>
          {currentValues.snippets?.map((snip, idx) => (
            <CodeSnippet key={idx} language={snip.language || "code"} code={snip.code || "// vacío"} />
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            {currentValues.tags
              ?.split(",")
              .map(t => t.trim())
              .filter(Boolean)
              .map(tag => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700/60"
                >
                  #{tag}
                </span>
              ))}
          </div>
        </div>
      ) : (
        /* Edit mode */
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                Título de la publicación
              </label>
              <input aria-label="Título"
                type="text"
                placeholder="Ej. Cómo optimizar consultas complejas en MongoDB con pipelines de agregación"
                maxLength={160}
                {...form.register("title")}
                className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-base font-medium focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              />
              {form.formState.errors.title && (
                <p className="text-xs text-rose-400 mt-1.5">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                  Comunidad / Tema
                </label>
                <select aria-label="Tema"
                  {...form.register("topic")}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                >
                  {topics.map(t => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
                {form.formState.errors.topic && (
                  <p className="text-xs text-rose-400 mt-1.5">{form.formState.errors.topic.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-400" /> Etiquetas (separadas por coma)
                </label>
                <input aria-label="Etiquetas"
                  type="text"
                  placeholder="typescript, mongodb, react"
                  {...form.register("tags")}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors font-mono"
                />
                {form.formState.errors.tags && (
                  <p className="text-xs text-rose-400 mt-1.5">{form.formState.errors.tags.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
                Contenido / Descripción técnica
              </label>
              <textarea aria-label="Contenido"
                rows={9}
                maxLength={12000}
                placeholder="Explica detalladamente el contexto, el problema o la solución técnica que estás compartiendo..."
                {...form.register("body")}
                className="w-full p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors resize-y font-normal"
              />
              {form.formState.errors.body && (
                <p className="text-xs text-rose-400 mt-1.5">{form.formState.errors.body.message}</p>
              )}
            </div>
          </div>

          {/* Snippets Section */}
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-cyan-400" /> Fragmentos de código ({fields.fields.length}/4)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Agrega fragmentos formateados de código para ilustrar tu publicación.
                </p>
              </div>

              {fields.fields.length < 4 && (
                <button
                  type="button"
                  onClick={() => fields.append({ language: "typescript", code: "" })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar código
                </button>
              )}
            </div>

            {fields.fields.map((field, idx) => (
              <div
                key={field.id}
                className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 relative group"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1 max-w-xs">
                    <span className="text-xs font-mono text-slate-400 font-semibold">Lenguaje:</span>
                    <select aria-label="Lenguaje del código"
                      {...form.register(`snippets.${idx}.language`)}
                      className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-cyan-300 text-xs font-mono focus:outline-none focus:border-cyan-500"
                    >
                      {CODE_LANGUAGES.map(lang => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => fields.remove(idx)}
                    className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                    title="Eliminar fragmento"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <textarea aria-label="Código"
                  rows={6}
                  placeholder="// Escribe o pega tu código aquí..."
                  {...form.register(`snippets.${idx}.code`)}
                  className="w-full p-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-600 font-mono text-xs leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 resize-y"
                />
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 rounded-xl text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={saveAction.isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
            >
              {saveAction.isPending ? (
                "Guardando..."
              ) : isEditing ? (
                <>
                  <Save className="w-4 h-4" /> Guardar cambios
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Publicar ahora
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// --- PROFILE EDITOR ---
export function ProfileEditor({ user }: { user: UserType }) {
  const [success, setSuccess] = useState(false);
  const action = useAction(() => {
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  });

  return (
    <form
      className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4"
      onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        action.mutate({
          path: "/users/me",
          method: "PATCH",
          data: Object.fromEntries(data),
        });
      }}
    >
      <h3 className="text-base font-bold text-white flex items-center gap-2">
        <User className="w-4 h-4 text-emerald-400" /> Editar información de perfil
      </h3>

      {success && <SuccessMessage message="Perfil actualizado correctamente" />}
      <ErrorMessage error={action.error} />

      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
          Nombre visible
        </label>
        <input aria-label="Nombre del perfil"
          name="displayName"
          defaultValue={user.displayName}
          maxLength={80}
          required
          className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
          Biografía / Especialidad
        </label>
        <textarea aria-label="Biografía"
          name="bio"
          defaultValue={user.bio}
          rows={3}
          maxLength={500}
          placeholder="Cuéntale a la comunidad sobre tu experiencia, stack tecnológico o intereses..."
          className="w-full p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-sm leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors resize-y"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={action.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-md hover:shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {action.isPending ? "Guardando..." : "Guardar perfil"}
        </button>
      </div>
    </form>
  );
}
