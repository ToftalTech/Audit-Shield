# Architecture — Audit Shield

## 1. Positionnement

> Une plateforme indépendante de supervision et de sécurisation de la
> piste d'audit, connectable aux ERP et applications métiers, permettant
> de garantir l'intégrité des événements grâce au chaînage cryptographique.

Audit Shield répond à une question précise : **comment garantir la
confiance dans l'historique d'un système informatique utilisé pour
produire ou traiter des informations financières et opérationnelles ?**

Ce n'est pas un ERP, ni un outil de saisie : c'est une couche
d'observation indépendante. Odoo (ou Sage, SAP...) reste le système
opérationnel — Audit Shield reçoit ses événements et en construit une
preuve d'intégrité vérifiable indépendamment de l'ERP lui-même. C'est ce
qui rend la preuve utile : si l'ERP est compromis, altéré ou son historique
modifié a posteriori, Audit Shield conserve une trace indépendante qui
permet de le détecter.

## 2. Architecture conceptuelle

```text
ERP / Applications métiers
(Odoo, Sage, SAP, applications internes...)
                |
                | API / Webhooks / Connecteurs
                v
        Integration Layer
                |
                v
          Audit Shield Core
                |
        Cryptographic Engine
                |
                v
      Immutable Audit Ledger
                |
                v
        Audit Dashboard
```

### Connecteurs

Chaque système source (Odoo 19 pour le MVP) est équipé d'un connecteur qui
capture les événements métiers (création, modification, suppression,
validation) et les transmet à Audit Shield. Voir
`connectors/odoo19/README.md` pour l'implémentation Odoo.

### Integration Layer

Côté serveur, la couche d'intégration (implémentée dans `backend/src/`) :

- authentifie la source (clé d'API + signature HMAC) ;
- valide la structure du payload (schémas Zod) ;
- normalise l'événement avant de l'insérer dans le registre.

### Audit Shield Core

Le cœur du système (`backend/src/services`, `backend/src/crypto`) :

- calcule le hash de chaque événement, chaîné au hash précédent ;
- persiste les événements dans le registre append-only ;
- expose l'API de vérification d'intégrité ;
- gère les sources (connecteurs autorisés) et leurs clés d'API.

### Audit Dashboard

Interface web (`dashboard/`) : recherche et filtres, détail d'un
événement (diff avant/après, preuve cryptographique), historique complet
d'un objet métier, vérification d'intégrité de la chaîne, gestion des
sources.

## 3. Informations enregistrées par événement

```json
{
  "sequence": 42,
  "sourceId": "…",
  "sourceName": "Odoo 19 - Démo",
  "model": "account.move",
  "recordId": "128",
  "action": "UPDATE",
  "user": "admin",
  "occurredAt": "2026-08-05T15:30:00Z",
  "receivedAt": "2026-08-05T15:30:00.412Z",
  "oldValue": { "amount_total": 500000 },
  "newValue": { "amount_total": 700000 },
  "metadata": { "label": "INV/2026/0001" },
  "prevHash": "50c3edbe…",
  "hash": "cf07125e…"
}
```

`action` prend l'une des quatre valeurs `CREATE`, `UPDATE`, `DELETE`,
`VALIDATE` (cette dernière correspondant à une validation métier :
comptabilisation d'une facture, confirmation d'une commande d'achat,
validation d'un transfert de stock).

## 4. Chaînage cryptographique

Le MVP n'implémente pas une blockchain complète — il utilise les
mécanismes utiles à l'objectif d'audit : **hash, chaînage, horodatage,
vérification d'intégrité** (voir `backend/src/crypto/hash.ts`).

```text
Event 1                          Event 2                          Event 3
Hash précédent : 0000…            Hash précédent : A54F23…          Hash précédent : B98C21…
Hash actuel    : A54F23…          Hash actuel    : B98C21…          Hash actuel    : D44E90…
```

Le hash de chaque événement est un SHA-256 calculé sur une sérialisation
JSON canonique (clés triées récursivement) de ses champs, incluant le hash
précédent. Toute modification d'un événement passé — même d'un seul
caractère — change son hash, ce qui casse le chaînage attendu par
l'événement suivant : la vérification d'intégrité (`GET /api/v1/verify`)
le détecte et indique précisément où la chaîne casse.

Point de conception important : la vérification **relit toujours le
fichier du registre depuis le disque** avant de recalculer la chaîne,
plutôt que de faire confiance au cache mémoire du processus. Le scénario à
couvrir est justement celui d'une altération du fichier par un tiers
pendant que le serveur tourne.

### Blockchain : définition retenue

Une blockchain au sens strict implique un registre distribué, un mécanisme
de consensus, plusieurs nœuds et un chaînage cryptographique des blocs.
Audit Shield ne cherche pas à recréer cela pour le MVP : il retient les
propriétés utiles (hash, chaînage, horodatage, vérifiabilité) sans la
complexité d'un consensus distribué. Une évolution vers une blockchain
privée ou un registre distribué est envisageable (voir
`docs/ROADMAP.md`) si l'indépendance vis-à-vis d'un opérateur unique
devient un exigence (par exemple, plusieurs entités qui ne se font pas
mutuellement confiance).

## 5. Choix techniques

| Composant | Choix | Justification |
|---|---|---|
| Backend | Node.js + TypeScript + Express | Écosystème mature, API HTTP simple, typage fort pour un moteur cryptographique où la rigueur compte. |
| Stockage du registre | Fichier append-only (JSONL) + cache mémoire | Pour un MVP/projet de classe, une base de données est une complexité inutile. Le fichier est littéralement la "piste d'audit" : lisible, inspectable, sans dépendance externe. Aucune route de l'API ne permet de modifier ou supprimer une ligne déjà écrite. Migration vers PostgreSQL documentée en roadmap. |
| Stockage des sources | Fichier JSON, relu à chaque appel (pas de cache) | Petit volume, et la fraîcheur prime sur la performance pour une donnée de sécurité (une source créée ou révoquée doit être immédiatement effective). |
| Authentification connecteurs | Clé d'API (`Bearer`) + signature HMAC-SHA256 du corps de requête | Double facteur : la clé identifie la source, la signature garantit que le payload n'a pas été altéré en transit, indépendamment de TLS. |
| Authentification admin/dashboard | Jeton unique partagé (`ADMIN_TOKEN`) | Simplification MVP assumée — voir `docs/ROADMAP.md` pour la gestion fine des utilisateurs et rôles évoquée dans le cadrage initial. |
| Dashboard | React + Vite + TypeScript + Tailwind | Développement rapide, typage partagé avec le backend, pas de framework lourd pour un dashboard de consultation. |
| Connecteur Odoo | Module Python natif (mixin sur `create`/`write`/`unlink` + surcharge des actions de validation) | S'intègre nativement au cycle de vie ORM d'Odoo sans toucher au comportement métier existant ; un échec réseau ne bloque jamais une opération Odoo. |

## 6. Modèle de sécurité

1. **Ingestion** (`POST /api/v1/events`) : nécessite une clé d'API valide
   et non révoquée (`Authorization: Bearer <clé>`) *et* une signature
   HMAC-SHA256 du corps de requête (`X-Signature`, secret = la clé d'API).
2. **Consultation / administration** : nécessite le jeton d'administration
   (`X-Admin-Token`), comparé en temps constant pour limiter les attaques
   par mesure de latence.
3. **Clés d'API** : générées côté serveur, jamais stockées en clair (seul
   leur hash SHA-256 l'est), affichées une seule fois à la création ou à
   la rotation.
4. **Immutabilité** : aucune route de l'API ne permet de modifier ou
   supprimer un événement déjà enregistré.

## 7. Périmètre du MVP

Objets Odoo suivis : `account.move` (factures/écritures comptables),
`purchase.order` (achats), `stock.picking` (mouvements de stock). Le
périmètre est extensible à d'autres modèles Odoo (et, à terme, à d'autres
ERP) en appliquant le même mixin de traçabilité.

## 8. Limites connues du MVP

- Registre en fichier local, pas de réplication ni de haute disponibilité.
- Pas de gestion fine des utilisateurs/rôles côté Audit Shield (jeton
  admin unique).
- Le connecteur Odoo envoie les événements de façon synchrone, sans file
  d'attente ni rejeu automatique en cas d'échec réseau ponctuel.
- Un seul connecteur implémenté (Odoo 19) ; les autres ERP sont à
  développer sur le même modèle.

Voir `docs/ROADMAP.md` pour les évolutions envisagées sur chacun de ces
points.
