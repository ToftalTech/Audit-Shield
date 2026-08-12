# Roadmap d'évolution

Le MVP décrit dans `docs/ARCHITECTURE.md` fait des choix de simplification
volontaires, adaptés à un projet de classe et à une démonstration avec un
seul ERP connecté. Ce document liste les évolutions envisageables pour
rapprocher Audit Shield d'un produit de production.

## Multi-ERP

- Généraliser le mécanisme de connecteur au-delà d'Odoo : Sage, SAP,
  Microsoft Dynamics, applications internes.
- Pour les systèmes disposant d'une API/de webhooks : connecteur dédié sur
  le même modèle que `connectors/odoo19/`.
- Pour les systèmes sans API adaptée : middleware d'export planifié
  (CSV/SQL) transformé en événements Audit Shield, ou connecteur
  spécifique développé à la demande.
- Normaliser un schéma d'événement pivot indépendant de l'ERP source
  (le format actuel — `model`, `recordId`, `action`, `user`, `oldValue`,
  `newValue`, `metadata` — est déjà conçu pour être générique).

## Stockage et passage à l'échelle

- Remplacer le registre fichier (JSONL) et le fichier des sources par une
  base de données (PostgreSQL, avec une table append-only et des
  contraintes empêchant `UPDATE`/`DELETE` au niveau SQL).
- Pagination et index sur `model`/`recordId`/`sourceId` pour de gros
  volumes d'événements (le MVP fait un scan en mémoire, adapté à un volume
  de classe/démonstration).
- Réplication et sauvegarde du registre pour la haute disponibilité.

## Registre distribué / blockchain privée

Le MVP retient les propriétés utiles d'une blockchain (hash, chaînage,
horodatage, vérifiabilité) sans consensus distribué. Une évolution
pertinente si plusieurs entités qui ne se font pas mutuellement confiance
doivent partager la même preuve d'intégrité :

- ancrage périodique du hash de tête du registre sur une blockchain
  publique (Bitcoin/Ethereum timestamping) pour une preuve d'antériorité
  opposable à un tiers ;
- ou registre distribué privé (ex: Hyperledger Fabric) répliqué entre
  plusieurs nœuds (l'entreprise, son commissaire aux comptes, un tiers de
  confiance).

## Sécurité et gestion des accès

- Remplacer le jeton d'administration unique par une gestion fine des
  utilisateurs et rôles (lecture seule / gestion des sources / audit
  complet), comme évoqué dans le cadrage initial du projet ("gestion des
  utilisateurs et rôles" dans Audit Shield Core).
- Rotation automatique des clés d'API, expiration, alertes sur tentative
  d'authentification invalide répétée.
- Chiffrement au repos du registre (au-delà du hash d'intégrité, qui ne
  garantit pas la confidentialité).

## Résilience du connecteur

- File d'attente et rejeu automatique en cas d'échec réseau (aujourd'hui,
  un échec ponctuel de transmission est journalisé mais non rejoué) — par
  exemple via `queue_job` côté Odoo, ou un cron de rattrapage qui
  retransmet les événements non confirmés.
- Accusé de réception explicite et idempotence (déduplication si un même
  événement est renvoyé deux fois après un timeout réseau).

## Fonctionnalités du dashboard

- Recherche libre multi-champs (au-delà des filtres structurés actuels).
- Export de rapports d'audit (PDF/Excel) sur une période ou un objet
  donné.
- Alerting (email/Slack) en cas d'échec de vérification d'intégrité.
- Visualisation graphique de la chaîne (au-delà de la timeline actuelle).
- Authentification par utilisateur nommé (au lieu du jeton partagé),
  journalisation des consultations elles-mêmes (qui a consulté quoi).

## Périmètre fonctionnel

- Étendre le suivi à d'autres modèles Odoo (ventes, RH, immobilisations...).
- Support de règles de rétention/archivage légal du registre.
