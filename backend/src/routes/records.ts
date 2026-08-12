import { Router } from "express";
import { adminAuth } from "../middleware/auth";
import { getEventsForRecord } from "../storage/ledgerStore";

const router = Router();

/** Historique complet d'un objet métier (ex: la facture INV/2026/001 d'Odoo). */
router.get("/:model/:recordId/history", adminAuth, (req, res) => {
  const { model, recordId } = req.params;
  const events = getEventsForRecord(model, recordId);
  res.json({ model, recordId, events });
});

export default router;
