# Connecteur Odoo 19 — Audit Shield

Module Odoo (`audit_shield_connector`) qui transmet automatiquement à
**Audit Shield** les événements métiers sur :

- `account.move` (factures et écritures comptables)
- `purchase.order` (commandes d'achat)
- `stock.picking` (mouvements de stock)

Pour chaque objet suivi, le module transmet un événement à la création
(`CREATE`), à la suppression (`DELETE`), à la modification d'un champ suivi
(`UPDATE`), et à la validation (`VALIDATE` — comptabilisation d'une facture,
confirmation d'une commande d'achat, validation d'un transfert de stock).

## Installation

1. Copier le dossier `audit_shield_connector/` dans le répertoire `addons`
   de votre instance Odoo 19 (ou ajouter ce dépôt à `addons_path`).
2. Redémarrer Odoo, puis dans **Apps** : "Mettre à jour la liste des
   applications", rechercher **Audit Shield Connector**, l'installer.
3. Aller dans **Paramètres > Paramètres Généraux**, section **Audit
   Shield** :
   - Activer "Transmettre les événements vers Audit Shield" ;
   - Renseigner l'**URL de l'API** (ex: `http://localhost:4000` en local,
     ou l'URL publique d'Audit Shield Core) ;
   - Renseigner la **clé API** générée côté Audit Shield pour ce connecteur
     (voir ci-dessous) ;
   - Sauvegarder.

## Créer la source côté Audit Shield

Avant de configurer le connecteur, une source doit exister côté Audit
Shield Core (elle représente "ce connecteur Odoo" et porte sa clé d'API) :

```bash
cd backend
npm run source:create -- --name "Odoo 19 - Démo"
```

La commande affiche une clé d'API — à copier immédiatement dans le champ
"Clé API" des paramètres Odoo ci-dessus : elle ne sera plus jamais
affichée ensuite (seul son hash est conservé côté serveur).

## Sécurité du transport

Chaque événement envoyé est authentifié par deux mécanismes cumulés :

1. **Clé d'API** (`Authorization: Bearer <clé>`) — identifie la source.
2. **Signature HMAC-SHA256** du corps de la requête (`X-Signature`),
   calculée avec la clé d'API comme secret partagé — garantit que le
   contenu reçu par Audit Shield n'a pas été altéré en transit.

Voir `utils/client.py` pour l'implémentation, et
`backend/src/middleware/auth.ts` côté serveur pour la vérification.

## Comportement en cas d'échec réseau

Audit Shield est une couche d'observation indépendante : une panne réseau
ou une indisponibilité d'Audit Shield ne bloque jamais une opération Odoo.
Les échecs de transmission sont journalisés (log Odoo, niveau WARNING) mais
avalés. **Limite connue du MVP** : pas de file d'attente ni de rejeu
automatique — voir `docs/ROADMAP.md` à la racine du projet pour les
évolutions envisagées (job queue, cron de rattrapage).

## Choix de l'identifiant transmis (`recordId`)

Le connecteur transmet l'ID technique Odoo (stable dès la création) comme
`recordId`, plutôt que le numéro métier (ex: le numéro de facture), car ce
dernier n'est souvent attribué qu'à la validation — une facture brouillon a
pour `name` la valeur `"/"` jusqu'à sa comptabilisation, ce qui casserait le
regroupement de l'historique si plusieurs brouillons distincts partageaient
temporairement le même libellé. Le numéro métier lisible reste transmis
dans les métadonnées de chaque événement (`metadata.label`) pour rester
lisible dans le dashboard.

## Champs suivis (MVP)

| Modèle | Champs suivis (`UPDATE`) | Action de validation |
|---|---|---|
| `account.move` | `partner_id`, `invoice_date`, `amount_total`, `currency_id`, `ref`, `journal_id` | `action_post()` |
| `purchase.order` | `partner_id`, `date_order`, `amount_total`, `currency_id`, `date_planned` | `button_confirm()` |
| `stock.picking` | `partner_id`, `scheduled_date`, `origin`, `location_id`, `location_dest_id` | `button_validate()` |

Ce périmètre correspond au MVP décrit dans `docs/ARCHITECTURE.md` ; il est
extensible à d'autres modèles/champs en appliquant le même mixin
(`audit.shield.mixin`) à d'autres modèles Odoo.
