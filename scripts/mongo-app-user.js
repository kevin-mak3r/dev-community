const admin = db.getSiblingDB("admin");
if (!admin.auth(process.env.MONGO_INITDB_ROOT_USERNAME, process.env.MONGO_INITDB_ROOT_PASSWORD)) {
  throw new Error("No se pudo autenticar el administrador de MongoDB");
}

const app = db.getSiblingDB("devcommunity_db");
const user = process.env.DEVCOMMUNITY_APP_USER;
const password = process.env.DEVCOMMUNITY_APP_PASSWORD;
if (!user || !password || user === process.env.MONGO_INITDB_ROOT_USERNAME) {
  throw new Error("Define credenciales distintas para el usuario de aplicación");
}
if (!app.getUser(user)) {
  app.createUser({ user, pwd: password, roles: [{ role: "readWrite", db: "devcommunity_db" }] });
}
print("Usuario de aplicación disponible");

