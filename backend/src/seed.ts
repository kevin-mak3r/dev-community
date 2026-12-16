import mongoose from "mongoose";
import { z } from "zod";
import { config } from "./config.js";
import { connectDatabase, seedTopics } from "./database.js";
import { User } from "./modules/users/model.js";
import { slug } from "./http.js";

try {
  await connectDatabase(config.parse(process.env).MONGODB_URI);
  await seedTopics();
  if (process.env.DEVCOMMUNITY_ADMIN_USERNAME) {
    const username = slug.parse(process.env.DEVCOMMUNITY_ADMIN_USERNAME);
    const role = z.enum(["admin", "moderator"]).default("admin").parse(process.env.DEVCOMMUNITY_ADMIN_ROLE);
    const result = await User.updateOne({ username }, { $set: { role } });
    if (!result.matchedCount) throw new Error("Registra la cuenta antes de asignarle un rol");
  }
  console.log("Datos iniciales aplicados");
} catch (error) {
  console.error(error instanceof z.ZodError ? "Configuración inválida para el seeder" : "No se pudo aplicar el seeder");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
