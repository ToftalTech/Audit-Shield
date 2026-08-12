import path from "path";
import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT ?? 4000),
  adminToken: process.env.ADMIN_TOKEN ?? "",
  corsOrigins: (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  dataDir: path.resolve(process.cwd(), process.env.DATA_DIR ?? "./data"),
};

export const paths = {
  ledgerFile: path.join(config.dataDir, "ledger.jsonl"),
  sourcesFile: path.join(config.dataDir, "sources.json"),
};

if (!config.adminToken) {
  // eslint-disable-next-line no-console
  console.warn(
    "[audit-shield] ATTENTION : ADMIN_TOKEN n'est pas défini. " +
      "Les routes d'administration et le dashboard seront inaccessibles. " +
      "Copiez .env.example vers .env et définissez un jeton."
  );
}
