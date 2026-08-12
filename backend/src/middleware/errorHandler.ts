import { NextFunction, Request, Response } from "express";

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: `Route introuvable : ${req.method} ${req.path}` });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  // eslint-disable-next-line no-console
  console.error("[audit-shield] Erreur non gérée :", err);
  res.status(500).json({ error: "Erreur interne du serveur." });
}
