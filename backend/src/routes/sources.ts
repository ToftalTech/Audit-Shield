import { Router } from "express";
import { z } from "zod";
import { adminAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { createSource, listSources, revokeSource, rotateApiKey } from "../storage/sourceStore";

const router = Router();

router.get("/", adminAuth, (_req, res) => {
  res.json(listSources());
});

const createSchema = z.object({ name: z.string().min(2).max(100) });

/** Crée un nouveau connecteur autorisé et renvoie sa clé d'API (une seule fois). */
router.post("/", adminAuth, validateBody(createSchema), (req, res) => {
  const { name } = req.body as { name: string };
  const { source, apiKey } = createSource(name);
  res.status(201).json({
    source,
    apiKey,
    warning: "Cette clé d'API ne sera plus jamais affichée : conservez-la en lieu sûr.",
  });
});

router.post("/:id/rotate-key", adminAuth, (req, res) => {
  const apiKey = rotateApiKey(req.params.id);
  if (!apiKey) {
    res.status(404).json({ error: "Source introuvable." });
    return;
  }
  res.json({ apiKey, warning: "L'ancienne clé est désormais invalide." });
});

router.post("/:id/revoke", adminAuth, (req, res) => {
  const ok = revokeSource(req.params.id);
  if (!ok) {
    res.status(404).json({ error: "Source introuvable." });
    return;
  }
  res.json({ revoked: true });
});

export default router;
