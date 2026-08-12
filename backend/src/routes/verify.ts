import { Router } from "express";
import { adminAuth } from "../middleware/auth";
import { verifyChain, verifySingleEvent } from "../services/verifyService";

const router = Router();

/** Vérifie l'intégrité de l'ensemble de la chaîne de hash. */
router.get("/", adminAuth, (_req, res) => {
  res.json(verifyChain());
});

/** Vérifie qu'un événement précis n'a pas été altéré depuis son enregistrement. */
router.get("/:id", adminAuth, (req, res) => {
  const result = verifySingleEvent(req.params.id);
  if (!result.found) {
    res.status(404).json({ error: "Événement introuvable." });
    return;
  }
  res.json(result);
});

export default router;
