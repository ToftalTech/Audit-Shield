import cors from "cors";
import express from "express";
import { config } from "./config";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import eventsRouter from "./routes/events";
import healthRouter from "./routes/health";
import recordsRouter from "./routes/records";
import sourcesRouter from "./routes/sources";
import statsRouter from "./routes/stats";
import verifyRouter from "./routes/verify";

const app = express();

app.use(cors({ origin: config.corsOrigins }));

// Capture le corps brut de la requête (avant parsing JSON) : requis pour
// vérifier la signature HMAC des événements entrants (voir middleware/auth.ts).
app.use(
  express.json({
    limit: "2mb",
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = buf.toString("utf-8");
    },
  })
);

app.use("/api/v1/health", healthRouter);
app.use("/api/v1/events", eventsRouter);
app.use("/api/v1/sources", sourcesRouter);
app.use("/api/v1/verify", verifyRouter);
app.use("/api/v1/records", recordsRouter);
app.use("/api/v1/stats", statsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`[audit-shield] Audit Shield Core à l'écoute sur http://localhost:${config.port}`);
});
