import { Router } from "express";
import { adminAuth } from "../middleware/auth";
import { getStats } from "../services/statsService";

const router = Router();

router.get("/", adminAuth, (_req, res) => {
  res.json(getStats());
});

export default router;
