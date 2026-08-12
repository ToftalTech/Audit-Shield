# Déploiement — Dashboard sur Vercel, Backend sur Railway

Ce dépôt est un monorepo (`backend/`, `dashboard/`, `connectors/`). Chaque
plateforme doit être configurée pour ne construire que le sous-dossier qui
la concerne.

## Pourquoi pas tout sur Vercel ?

`dashboard/` est un SPA statique (React/Vite) : parfaitement adapté à
Vercel. `backend/` stocke le registre d'audit dans un fichier append-only
sur disque (`data/ledger.jsonl`) et sérialise le chaînage de hash via un
verrou en mémoire — deux choix incompatibles avec des fonctions serverless
(système de fichiers éphémère, plusieurs instances sans mémoire partagée).
Railway héberge un processus Node classique avec un disque persistant,
sans changement de code.

## 1. Backend sur Railway

1. Sur [railway.app](https://railway.app), **New Project > Deploy from
   GitHub repo**, sélectionner ce dépôt.
2. Dans les paramètres du service créé (**Settings**) :
   - **Root Directory** : `backend`
   - Railway détecte automatiquement Node.js (Nixpacks) et utilise les
     scripts `build`/`start` de `backend/package.json` — aucune commande à
     saisir manuellement.
3. **Variables** (onglet *Variables*) :

   | Variable | Valeur |
   |---|---|
   | `ADMIN_TOKEN` | un secret fort généré par vos soins (ex: `openssl rand -hex 32`) |
   | `DATA_DIR` | `/data` |
   | `CORS_ORIGIN` | l'URL Vercel du dashboard (à renseigner **après** l'étape 2, ex: `https://audit-shield.vercel.app`) |

   Railway fournit déjà `PORT` automatiquement — ne pas le redéfinir, le
   backend le lit via `process.env.PORT`.

4. **Volume persistant** (onglet *Volumes* du service) : créer un volume
   monté sur `/data`. C'est indispensable : sans lui, le registre d'audit
   et les sources seraient perdus à chaque redéploiement.
5. Déployer. Noter l'URL publique générée (**Settings > Networking >
   Generate Domain**), ex: `https://audit-shield-backend.up.railway.app`.
6. Vérifier : `curl https://<url-railway>/api/v1/health` doit répondre
   `{"status":"ok",...}`.

## 2. Dashboard sur Vercel

1. Sur [vercel.com](https://vercel.com), **Add New > Project**,
   importer ce dépôt.
2. Dans **Configure Project** :
   - **Root Directory** : `dashboard`
   - Framework preset : *Vite* (détecté automatiquement)
   - Build command / Output directory : par défaut (`npm run build` /
     `dist`), rien à changer.
   - **Aucune variable d'environnement n'est nécessaire** : l'URL de
     l'API et le jeton d'administration sont saisis dans l'écran de
     connexion du dashboard et stockés dans le `localStorage` du
     navigateur, pas au moment du build.
3. Déployer. Noter l'URL générée, ex: `https://audit-shield.vercel.app`.

## 3. Relier les deux

1. Retourner sur Railway, mettre à jour la variable `CORS_ORIGIN` avec
   l'URL Vercel obtenue à l'étape 2 (sans slash final), puis redéployer le
   service pour que la nouvelle valeur soit prise en compte.
2. Ouvrir le dashboard Vercel, se connecter avec :
   - URL de l'API : l'URL Railway (étape 1.5) ;
   - Jeton d'administration : la valeur `ADMIN_TOKEN` définie à l'étape 1.3.
3. Créer la première source directement depuis l'onglet **Sources** du
   dashboard (bouton "Créer") — plus besoin du CLI en production, la clé
   d'API générée s'affiche une seule fois à l'écran.

## 4. Connecter le connecteur Odoo

Dans les paramètres Odoo (**Paramètres Généraux > Audit Shield**),
renseigner l'URL Railway (étape 1.5) et la clé d'API créée à l'étape 3.
Voir `connectors/odoo19/README.md` pour le détail.

## Redéploiements

- **Dashboard** : chaque `git push` sur la branche connectée redéploie
  automatiquement sur Vercel.
- **Backend** : idem sur Railway. Le volume `/data` persiste entre les
  redéploiements — le registre d'audit n'est jamais perdu par un déploiement
  de code (seule la suppression explicite du volume l'effacerait).

## Limites à connaître en production

- `ADMIN_TOKEN` est un jeton unique partagé (pas de comptes utilisateurs
  distincts) — voir `docs/ROADMAP.md`.
- Un seul volume/instance : pas de haute disponibilité ni de réplication
  du registre. Suffisant pour une démonstration ou un usage de classe, pas
  pour une production critique en l'état.
