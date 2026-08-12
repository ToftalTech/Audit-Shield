import fs from "fs";
import { randomUUID } from "crypto";
import { config, paths } from "../config";
import { generateApiKey, hashApiKey, safeEqual } from "../crypto/hash";
import { PublicSource, Source } from "../types";

/**
 * Les sources (connecteurs) sont les systèmes autorisés à envoyer des
 * événements à Audit Shield (ex : "Odoo 19 - Base de démonstration").
 * Stockage en JSON simple : là encore, suffisant pour un MVP, avec un chemin
 * de migration vers une vraie base documenté dans docs/ROADMAP.md.
 *
 * Une clé d'API a la forme `<sourceId>.<secret>`. Seul le hash SHA-256 du
 * secret est conservé sur disque : la clé en clair n'est montrée qu'une
 * seule fois, au moment de sa création ou de sa rotation.
 */

function ensureDataDir(): void {
  fs.mkdirSync(config.dataDir, { recursive: true });
}

/**
 * Contrairement au registre d'audit (voir ledgerStore), les sources ne sont
 * volontairement PAS mises en cache en mémoire : le fichier est relu à
 * chaque appel. Ce fichier reste minuscule (quelques connecteurs tout au
 * plus) et la fraîcheur des données prime ici, car il porte des informations
 * de sécurité (clés d'API, révocation) — la création d'une source via le
 * script CLI `npm run source:create` (un processus séparé du serveur HTTP)
 * doit être immédiatement visible sans redémarrer le serveur.
 */
function load(): Source[] {
  ensureDataDir();
  if (!fs.existsSync(paths.sourcesFile)) {
    fs.writeFileSync(paths.sourcesFile, "[]");
  }
  return JSON.parse(fs.readFileSync(paths.sourcesFile, "utf-8"));
}

function persist(sources: Source[]): void {
  fs.writeFileSync(paths.sourcesFile, JSON.stringify(sources, null, 2));
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function listSources(): PublicSource[] {
  return load().map(toPublic);
}

function toPublic(s: Source): PublicSource {
  return { id: s.id, name: s.name, slug: s.slug, createdAt: s.createdAt, revoked: s.revoked };
}

export function getSourceById(id: string): Source | undefined {
  return load().find((s) => s.id === id);
}

/**
 * Crée une nouvelle source et sa clé d'API. La clé en clair est renvoyée
 * une seule fois par cette fonction — elle n'est jamais stockée ni
 * consultable à nouveau ensuite (seul son hash l'est).
 */
export function createSource(name: string): { source: PublicSource; apiKey: string } {
  const sources = load();
  const id = randomUUID();
  const apiKey = generateApiKey(id);
  const source: Source = {
    id,
    name,
    slug: slugify(name) || id,
    apiKeyHash: hashApiKey(apiKey),
    createdAt: new Date().toISOString(),
    revoked: false,
  };
  sources.push(source);
  persist(sources);
  return { source: toPublic(source), apiKey };
}

/** Révoque une source : ses futures requêtes d'ingestion seront rejetées. */
export function revokeSource(id: string): boolean {
  const sources = load();
  const source = sources.find((s) => s.id === id);
  if (!source) return false;
  source.revoked = true;
  persist(sources);
  return true;
}

/** Génère une nouvelle clé d'API pour une source existante, invalidant l'ancienne. */
export function rotateApiKey(id: string): string | undefined {
  const sources = load();
  const source = sources.find((s) => s.id === id);
  if (!source) return undefined;
  const apiKey = generateApiKey(id);
  source.apiKeyHash = hashApiKey(apiKey);
  persist(sources);
  return apiKey;
}

/**
 * Vérifie une clé d'API présentée par un connecteur et retourne la source
 * correspondante si elle est valide et non révoquée.
 */
export function verifyApiKey(apiKey: string): Source | undefined {
  const separatorIndex = apiKey.indexOf(".");
  if (separatorIndex === -1) return undefined;
  const sourceId = apiKey.slice(0, separatorIndex);
  const source = load().find((s) => s.id === sourceId);
  if (!source || source.revoked) return undefined;
  const presentedHash = hashApiKey(apiKey);
  if (!safeEqual(presentedHash, source.apiKeyHash)) return undefined;
  return source;
}
