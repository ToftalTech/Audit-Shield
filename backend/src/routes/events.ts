import { Router } from "express";
import { z } from "zod";
import { adminAuth, sourceAuth } from "../middleware/auth";
import { validateBody, validateQuery } from "../middleware/validate";
import { recordEvent } from "../services/eventService";
import { getEventById, queryEvents } from "../storage/ledgerStore";
import { IncomingEventPayload } from "../types";

const router = Router();

const ACTIONS = ["CREATE", "UPDATE", "DELETE", "VALIDATE"] as const;

const incomingEventSchema = z.object({
  model: z.string().min(1, "model est requis (ex: account.move)"),
  recordId: z.string().min(1, "recordId est requis"),
  action: z.enum(ACTIONS),
  user: z.string().min(1, "user est requis"),
  // Format libre accepté (les connecteurs, notamment Odoo, ne fournissent pas
  // toujours un ISO 8601 strict) : on ne contraint que la présence d'une chaîne.
  occurredAt: z.string().min(1).optional(),
  oldValue: z.unknown().optional(),
  newValue: z.unknown().optional(),
  metadata: z.unknown().optional(),
});

/**
 * Point d'entrée d'ingestion : les connecteurs (sources) publient ici les
 * événements métiers capturés depuis les ERP / applications connectées.
 * Authentification à deux facteurs (clé API + signature HMAC) via sourceAuth.
 */
router.post("/", sourceAuth, validateBody(incomingEventSchema), async (req, res, next) => {
  try {
    const payload = req.body as IncomingEventPayload;
    const event = await recordEvent(req.source!, payload);
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
});

const listQuerySchema = z.object({
  model: z.string().optional(),
  recordId: z.string().optional(),
  action: z.enum(ACTIONS).optional(),
  user: z.string().optional(),
  sourceId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

/** Consultation du registre par le dashboard : recherche, filtres, pagination. */
router.get("/", adminAuth, validateQuery(listQuerySchema), (req, res) => {
  const q = req.query as unknown as z.infer<typeof listQuerySchema>;
  const { items, total } = queryEvents(
    {
      model: q.model,
      recordId: q.recordId,
      action: q.action,
      user: q.user,
      sourceId: q.sourceId,
      from: q.from,
      to: q.to,
    },
    { limit: q.limit, offset: q.offset }
  );
  res.json({ items, total, limit: q.limit, offset: q.offset });
});

router.get("/:id", adminAuth, (req, res) => {
  const event = getEventById(req.params.id);
  if (!event) {
    res.status(404).json({ error: "Événement introuvable." });
    return;
  }
  res.json(event);
});

export default router;
