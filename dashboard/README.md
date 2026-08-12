# Audit Shield — Dashboard

Interface web de consultation du registre d'audit : recherche et filtres,
détail d'un événement (diff avant/après, preuve de hash), historique d'un
enregistrement métier, vérification d'intégrité de la chaîne, gestion des
sources (connecteurs).

## Démarrer en local

```bash
npm install
npm run dev
```

Ouvre <http://localhost:5173>. Au premier accès, l'écran de connexion
demande :

- l'**URL de l'API** Audit Shield Core (ex: `http://localhost:4000`) ;
- le **jeton d'administration** (`ADMIN_TOKEN` configuré côté backend).

Ces informations sont conservées dans le `localStorage` du navigateur —
aucune variable d'environnement de build n'est nécessaire côté dashboard
(voir `docs/ROADMAP.md` pour l'évolution vers une authentification par
utilisateur).

## Build de production

```bash
npm run build
```

Génère un bundle statique dans `dist/`, à servir par n'importe quel serveur
HTTP statique (ou à héberger derrière le même reverse proxy que l'API).
