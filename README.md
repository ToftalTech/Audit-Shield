# Audit Shield

**Une couche indépendante de confiance et d'intégrité pour les systèmes
d'information d'entreprise.**

Audit Shield est une plateforme indépendante de supervision et de
sécurisation de la piste d'audit, connectable aux ERP et applications
métiers (Odoo, Sage, SAP...), qui garantit l'intégrité des événements grâce
à un chaînage cryptographique de type "blockchain-like".

Audit Shield ne remplace pas votre ERP : il observe les événements qu'il
produit (créations, modifications, suppressions, validations) et en
construit une preuve indépendante, vérifiable à tout moment, y compris si
l'ERP lui-même venait à être compromis ou son historique altéré.

```text
ERP / Applications métiers
(Odoo, Sage, SAP, applications internes...)
                |
                | API / Webhooks / Connecteurs
                v
        Integration Layer
                |
                v
          Audit Shield
                |
        Cryptographic Engine
                |
                v
      Immutable Audit Ledger
                |
                v
        Audit Dashboard
```

## Contenu du dépôt

| Dossier | Rôle |
|---|---|
| [`backend/`](backend) | Audit Shield Core : API d'ingestion, moteur de chaînage cryptographique, API de vérification. Node.js/TypeScript/Express. |
| [`dashboard/`](dashboard) | Interface web de consultation du registre, de vérification d'intégrité et de gestion des sources. React/Vite/Tailwind. |
| [`connectors/odoo19/`](connectors/odoo19) | Connecteur Odoo 19 : module Python qui transmet les événements métiers (factures, achats, stock) à Audit Shield. |
| [`docs/`](docs) | Architecture détaillée, scénario de démonstration, roadmap d'évolution. |

## Démarrage rapide

### 1. Audit Shield Core (backend)

```bash
cd backend
npm install
cp .env.example .env      # définir ADMIN_TOKEN
npm run dev                # démarre l'API sur http://localhost:4000
```

Créer une première source (connecteur) :

```bash
npm run source:create -- --name "Odoo 19 - Démo"
```

La clé d'API affichée est à renseigner côté connecteur — elle ne sera plus
jamais affichée ensuite.

### 2. Dashboard

```bash
cd dashboard
npm install
npm run dev                # http://localhost:5173
```

Se connecter avec l'URL de l'API (`http://localhost:4000`) et le
`ADMIN_TOKEN` défini à l'étape précédente.

### 3. Connecteur Odoo 19

Voir [`connectors/odoo19/README.md`](connectors/odoo19/README.md) pour
l'installation du module dans une instance Odoo 19 et sa configuration
(URL de l'API + clé générée à l'étape 1).

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — positionnement, choix
  techniques, modèle de données, modèle de sécurité, limites du MVP.
- [`docs/DEMO.md`](docs/DEMO.md) — scénario de démonstration pas à pas.
- [`docs/DEPLOY.md`](docs/DEPLOY.md) — déploiement du dashboard sur
  Vercel et du backend sur Railway.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — évolutions envisagées
  (multi-ERP, registre distribué, gestion fine des rôles...).

## Principe de fonctionnement

Chaque événement métier capturé (ex: modification du montant d'une
facture) est stocké avec un hash SHA-256 qui dépend de son contenu **et**
du hash de l'événement précédent :

```text
Event 1                          Event 2
Hash précédent : 0000…            Hash précédent : A54F23…
Hash actuel    : A54F23…          Hash actuel    : B98C21…
```

Si le contenu d'un événement passé est altéré — même d'un seul caractère —
son hash change, ce qui casse le chaînage attendu par l'événement suivant :
la vérification d'intégrité (`GET /api/v1/verify`, recalculée depuis le
fichier du registre à chaque appel) détecte alors précisément où la chaîne
a été compromise.

## Licence

Projet pédagogique — voir avec l'auteur pour toute réutilisation.
