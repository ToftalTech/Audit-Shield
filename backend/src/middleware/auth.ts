import { NextFunction, Request, Response } from "express";
import { config } from "../config";
import { computeHmacSignature, safeEqual } from "../crypto/hash";
import { verifyApiKey } from "../storage/sourceStore";

/**
 * Authentification à deux niveaux pour les connecteurs (sources) :
 *
 * 1. Clé d'API (en-tête `Authorization: Bearer <clé>`) : identifie et
 *    authentifie le système source.
 * 2. Signature HMAC-SHA256 du corps de la requête (en-tête `X-Signature`),
 *    calculée par le connecteur avec la clé d'API comme secret partagé.
 *    Elle garantit que le payload reçu est bien celui envoyé par la source
 *    (authenticité du message), indépendamment de la clé elle-même.
 *
 * Les deux contrôles sont requis pour ingérer un événement : c'est le
 * "système d'authentification des sources" évoqué dans la note de cadrage
 * du projet.
 */
export function sourceAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Authentification requise : en-tête 'Authorization: Bearer <clé API>' manquant.",
    });
    return;
  }

  const apiKey = header.slice("Bearer ".length).trim();
  const source = verifyApiKey(apiKey);
  if (!source) {
    res.status(401).json({ error: "Clé API invalide, révoquée ou inconnue." });
    return;
  }

  const signature = req.header("x-signature");
  if (!signature) {
    res.status(401).json({
      error: "Signature manquante : en-tête 'X-Signature' requis (HMAC-SHA256 du corps de la requête).",
    });
    return;
  }

  const expectedSignature = computeHmacSignature(apiKey, req.rawBody ?? "");
  if (!safeEqual(signature, expectedSignature)) {
    res.status(401).json({
      error: "Signature invalide : le corps de la requête ne correspond pas à la signature fournie.",
    });
    return;
  }

  req.source = source;
  next();
}

/**
 * Authentification des routes d'administration (gestion des sources) et du
 * dashboard, via un jeton unique partagé (MVP — voir docs/ROADMAP.md pour
 * l'évolution vers une gestion fine des utilisateurs et rôles).
 */
export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.header("x-admin-token");
  if (!config.adminToken || !token || !safeEqual(token, config.adminToken)) {
    res.status(401).json({ error: "Jeton d'administration invalide ou manquant (en-tête X-Admin-Token)." });
    return;
  }
  next();
}
