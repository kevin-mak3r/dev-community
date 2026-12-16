import mongoose from "mongoose";
import { createApp, log } from "./app.js";
import { config } from "./config.js";
import { connectDatabase, seedTopics } from "./database.js";

try {
  const env = config.parse(process.env);
  await connectDatabase(env.MONGODB_URI);
  await seedTopics();
  const server = createApp(env.WEB_ORIGIN, env.COOKIE_SECURE).listen(env.PORT, () => {
    log.info({ port: env.PORT }, "API en escucha");
  });
  server.on("error", async error => {
    log.error({ type: error.name }, "La API no pudo escuchar");
    await mongoose.disconnect();
    process.exitCode = 1;
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => server.close(async () => { await mongoose.disconnect(); }));
  }
} catch (error) {
  log.error({ type: error instanceof Error ? error.name : "Unknown" }, "Comprueba la configuración y la conexión con MongoDB");
  await mongoose.disconnect();
  process.exitCode = 1;
}
