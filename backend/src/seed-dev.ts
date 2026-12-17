import mongoose from "mongoose";
import { config } from "./config.js";
import { connectDatabase, seedTopics } from "./database.js";
import { hashPassword } from "./modules/auth/service.js";
import { Comment } from "./modules/comments/model.js";
import { Post } from "./modules/posts/model.js";
import { Reaction } from "./modules/reactions/model.js";
import { Tag } from "./modules/tags/model.js";
import { Topic } from "./modules/topics/model.js";
import { User } from "./modules/users/model.js";

async function seedDev() {
  // Validar antes de abrir MongoDB o crear temas.
  if (process.env.NODE_ENV === "production") throw new Error("Semilla de desarrollo deshabilitada en producción");
  const pw = process.env.DEVCOMMUNITY_SEED_PASSWORD;
  if (!pw || pw.length < 12 || pw.length > 128) throw new Error("DEVCOMMUNITY_SEED_PASSWORD requiere entre 12 y 128 caracteres");
  const env = config.parse(process.env);
  await connectDatabase(env.MONGODB_URI);
  await seedTopics();

  // Additional topics for richer community experience
  const extraTopics = [
    { slug: "devops", name: "DevOps & Cloud" },
    { slug: "arquitectura", name: "Arquitectura & Buenas Prácticas" },
  ];
  for (const t of extraTopics) {
    await Topic.updateOne({ slug: t.slug }, { $setOnInsert: t }, { upsert: true });
  }

  const defaultPasswordHash = await hashPassword(pw);

  const devUsers: Array<{
    username: string;
    email: string;
    displayName: string;
    bio: string;
    role: "member" | "moderator" | "admin";
    passwordHash: string;
  }> = [
    {
      username: "admin",
      email: "admin@devcommunity.local",
      displayName: "Alex Rivera",
      bio: "Tech Lead & Administrador de DevCommunity. Enfocado en sistemas distribuidos y open source.",
      role: "admin",
      passwordHash: defaultPasswordHash,
    },
    {
      username: "elena_ts",
      email: "elena@devcommunity.local",
      displayName: "Elena Ramos",
      bio: "Senior Frontend Engineer | Tech Speaker. Especialista en React 19, Next.js y diseño de interfaces accesibles.",
      role: "member",
      passwordHash: defaultPasswordHash,
    },
    {
      username: "marcos_db",
      email: "marcos@devcommunity.local",
      displayName: "Marcos Silva",
      bio: "Database Architect & Performance Specialist. MongoDB Master & apasionado por los datos a gran escala.",
      role: "member",
      passwordHash: defaultPasswordHash,
    },
    {
      username: "carlos_dev",
      email: "carlos@devcommunity.local",
      displayName: "Carlos Mendoza",
      bio: "Full Stack Developer. Amante de TypeScript, Node.js y la arquitectura limpia sin rodeos.",
      role: "member",
      passwordHash: defaultPasswordHash,
    },
    {
      username: "sofia_cloud",
      email: "sofia@devcommunity.local",
      displayName: "Sofía Castro",
      bio: "DevOps Engineer & SRE. Automatización con Docker, Kubernetes, CI/CD y observabilidad.",
      role: "moderator",
      passwordHash: defaultPasswordHash,
    },
  ];

  const userMap = new Map<string, mongoose.Types.ObjectId>();

  for (const u of devUsers) {
    const existing = await User.findOne({ username: u.username });
    if (!existing) {
      const created = await User.create(u);
      userMap.set(u.username, created._id);
    } else {
      userMap.set(u.username, existing._id);
    }
  }

  // Sample realistic dev posts
  const devPosts = [
    {
      authorUsername: "marcos_db",
      title: "Optimización de índices compuestos en MongoDB 8.0 para consultas de alta concurrencia",
      topic: "bases-de-datos",
      tags: ["mongodb", "performance", "nosql", "backend"],
      body: "Al diseñar colecciones en MongoDB que manejan millones de lecturas por minuto, el orden de los campos en el índice compuesto (Equality, Sort, Range - regla ESR) es determinante para evitar lecturas in-memory y colisiones de ordenamiento.\n\nEn MongoDB 8.0, las mejoras en el motor WiredTiger reducen drásticamente la latencia en queries con prefijos exactos seguidos de ordenamiento temporal. Aquí comparto el patrón que implementamos recientemente para el feed principal de actividad:",
      snippets: [
        {
          language: "typescript",
          code: `// Regla ESR: Equality (hidden, topic) -> Sort (createdAt) -> Range (_id)
schema.index(
  { hidden: 1, topic: 1, createdAt: -1 },
  { background: true, name: "idx_feed_topic_created" }
);

// Consulta óptima en Mongoose:
const posts = await Post.find({ hidden: false, topic: "bases-de-datos" })
  .sort({ createdAt: -1 })
  .limit(20)
  .lean();`,
        },
        {
          language: "json",
          code: `// explain("executionStats") output:
{
  "stage": "FETCH",
  "nReturned": 20,
  "executionTimeMillis": 2,
  "totalKeysExamined": 20,
  "totalDocsExamined": 20
}`,
        },
      ],
    },
    {
      authorUsername: "elena_ts",
      title: "Patrones avanzados con React 19 y Server Actions en Next.js App Router",
      topic: "frontend",
      tags: ["react", "nextjs", "typescript", "frontend"],
      body: "React 19 introduce primitivas nativas que transforman la forma en que manejamos formularios asíncronos y transiciones en la interfaz sin necesidad de estados booleanos manuales dispersos.\n\nEl hook useActionState combinado con optimistic updates permite una respuesta visual instantánea en interacciones como dar Like o agregar un comentario en tiempo real:",
      snippets: [
        {
          language: "tsx",
          code: `"use client";
import { useActionState, useOptimistic } from "react";

export function ReactionButton({ postId, initialCount }: Props) {
  const [optimisticCount, setOptimistic] = useOptimistic(
    initialCount,
    (current, update: number) => current + update
  );

  const [state, formAction, isPending] = useActionState(async () => {
    setOptimistic(1);
    await toggleReactionApi(postId);
  }, null);

  return (
    <button formAction={formAction} disabled={isPending} className="badge-btn">
      <HeartIcon className={isPending ? "pulse" : ""} />
      <span>{optimisticCount}</span>
    </button>
  );
}`,
        },
      ],
    },
    {
      authorUsername: "carlos_dev",
      title: "Validación estricta en tiempo de ejecución con Zod y tipado inferido en TypeScript",
      topic: "backend",
      tags: ["typescript", "zod", "nodejs", "architecture"],
      body: "Uno de los mayores errores en aplicaciones TypeScript es asumir que los tipos estáticos en tiempo de compilación protegen contra datos corruptos en tiempo de ejecución. La frontera de red siempre debe ser desconfiada.\n\nAl combinar Zod con DTOs inferidos, eliminamos la duplicidad de interfaces y aseguramos que cada endpoint de la API valide tanto el body como los query params y headers:",
      snippets: [
        {
          language: "typescript",
          code: `import { z } from "zod";

export const createPostSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10).max(12000),
  topic: z.string().regex(/^[a-z0-9-]+$/),
  tags: z.array(z.string().toLowerCase()).max(8),
  snippets: z.array(z.object({
    language: z.string().max(40),
    code: z.string().max(8000)
  })).max(4).default([]),
}).strict();

export type CreatePostInput = z.infer<typeof createPostSchema>;`,
        },
      ],
    },
    {
      authorUsername: "sofia_cloud",
      title: "Multi-stage Docker builds ultra optimizados para Node.js y Next.js en producción",
      topic: "devops",
      tags: ["docker", "devops", "cloud", "deployment"],
      body: "Reducir el tamaño de las imágenes Docker no solo acelera los despliegues en CI/CD, sino que minimiza la superficie de ataque al no incluir herramientas de compilación ni dependencias de desarrollo en el runtime de producción.\n\nCon una estrategia multi-stage basada en node:22-bookworm-slim y npm prune, logramos imágenes de menos de 180MB listas para producción:",
      snippets: [
        {
          language: "dockerfile",
          code: `# Etapa 1: Build y compilación
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Etapa 2: Runtime limpio
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 4000
CMD ["node", "dist/server.js"]`,
        },
      ],
    },
    {
      authorUsername: "elena_ts",
      title: "Diseño de un tema oscuro profesional: Más allá del #000000 puro",
      topic: "frontend",
      tags: ["css", "ui", "tailwindcss", "frontend"],
      body: "Un error común al implementar Dark Mode es usar negro puro (#000000) de fondo con blanco puro (#ffffff) de texto. Esto genera un contraste excesivo que fatiga la vista del desarrollador durante sesiones prolongadas.\n\nUna paleta profesional utiliza tonos grafito y pizarra con subtonos fríos o esmeralda, bordes sutiles con translucidez (rgba) y sombras de profundidad sutiles:",
      snippets: [
        {
          language: "css",
          code: `:root {
  --bg-primary: #090d16;    /* Fondo principal: pizarra cósmico */
  --bg-surface: #111827;    /* Tarjetas y paneles */
  --bg-elevated: #161f30;   /* Dropdowns y modales */
  --border-subtle: #1f293d; /* Bordes delicados */
  --text-main: #f8fafc;     /* Alto contraste suave */
  --text-muted: #94a3b8;    /* Metadatos y etiquetas secundarias */
  --accent-cyan: #06b6d4;   /* Énfasis y estados activos */
  --accent-emerald: #10b981;/* Botones primarios y éxito */
}`,
        },
      ],
    },
  ];

  for (const postData of devPosts) {
    const authorId = userMap.get(postData.authorUsername);
    if (!authorId) continue;

    const existingPost = await Post.findOne({ title: postData.title });
    if (!existingPost) {
      // Ensure tags in Tag collection
      for (const t of postData.tags) {
        await Tag.updateOne({ slug: t }, { $setOnInsert: { slug: t } }, { upsert: true });
      }

      const post = await Post.create({
        author: authorId,
        title: postData.title,
        body: postData.body,
        topic: postData.topic,
        tags: postData.tags,
        snippets: postData.snippets,
      });

      // Add a couple of realistic reactions
      const otherUsers = Array.from(userMap.entries()).filter(([uname]) => uname !== postData.authorUsername);
      if (otherUsers.length > 0) {
        await Reaction.create({
          post: post._id,
          user: otherUsers[0][1],
          kind: "like",
        });
      }
      if (otherUsers.length > 1) {
        await Reaction.create({
          post: post._id,
          user: otherUsers[1][1],
          kind: "insightful",
        });

        // Add a realistic comment
        const comment = await Comment.create({
          post: post._id,
          author: otherUsers[1][1],
          body: "¡Excelente explicación! Me ayudó mucho a clarificar la estrategia en nuestro equipo.",
          depth: 0,
        });

        // Add a nested reply from post author
        await Comment.create({
          post: post._id,
          author: authorId,
          parent: comment._id,
          body: "¡Muchas gracias! Me alegra que sea de utilidad. En el próximo post cubriré cómo monitorear esto con métricas.",
          depth: 1,
        });
      }
    }
  }

  console.log("Seeder de desarrollo aplicado exitosamente sin sobrescribir datos existentes.");
}

try {
  await seedDev();
} catch (error) {
  console.error("Error al aplicar seeder de desarrollo:", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
