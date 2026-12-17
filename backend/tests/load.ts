import { once } from "node:events";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { connectDatabase, seedTopics } from "../src/database.js";

const uri = new URL(process.env.TEST_MONGODB_URI ?? "");
if (!["127.0.0.1", "localhost"].includes(uri.hostname) || uri.protocol !== "mongodb:") throw Error("Se requiere MongoDB local");
uri.pathname = "/devcommunity_load_" + randomUUID();
await connectDatabase(uri.toString());
const server = createApp("http://localhost:3000", false).listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  await seedTopics();
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error("Puerto inválido");
  const base = "http://127.0.0.1:" + addr.port + "/api";
  const paths = ["/topics", "/posts", "/tags", "/search?q=MongoDB"];
  for (const concurrency of [1, 4, 12]) {
    const times: number[] = [];
    const start = performance.now();
    await Promise.all(Array.from({ length: concurrency }, async (_, worker) => {
      for (let i = worker; i < 72; i += concurrency) {
        const t = performance.now();
        const res = await fetch(base + paths[i % paths.length], { signal: AbortSignal.timeout(10000) });
        if (res.status !== 200) throw Error("HTTP " + res.status);
        await res.json();
        times.push(performance.now() - t);
      }
    }));
    times.sort((a,b) => a-b);
    console.log("BENCH", { concurrency, requests: times.length, rps: Math.round(72000 / (performance.now()-start)), p95ms: Math.round(times[68]) });
  }
} finally {
  server.close();
  if (mongoose.connection.name === uri.pathname.slice(1)) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
