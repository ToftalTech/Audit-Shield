# Scénario de démonstration

Objectif : montrer concrètement que l'ERP (Odoo 19) continue de faire son
travail habituel, tandis qu'Audit Shield apporte une couche indépendante
de traçabilité et de preuve d'intégrité — sans que le professeur ait besoin
de faire confiance à une simple affirmation : il peut créer/modifier une
opération lui-même, puis vérifier dans Audit Shield.

## Préparatifs (avant la démonstration)

### 1. Démarrer Audit Shield Core

```bash
cd backend
npm install
cp .env.example .env      # définir un ADMIN_TOKEN
npm run dev               # http://localhost:4000
```

### 2. Créer une source pour Odoo

```bash
npm run source:create -- --name "Odoo 19 - Démo"
```

→ Conserver la clé d'API affichée (elle ne sera plus jamais montrée).

### 3. Démarrer le dashboard

```bash
cd dashboard
npm install
npm run dev                # http://localhost:5173
```

Se connecter avec l'URL de l'API (`http://localhost:4000`) et le
`ADMIN_TOKEN`.

### 4. Installer et configurer le connecteur dans Odoo 19

Voir `connectors/odoo19/README.md`. En résumé :

1. Copier `connectors/odoo19/audit_shield_connector/` dans les addons Odoo.
2. Installer l'application **Audit Shield Connector**.
3. Paramètres Généraux > section **Audit Shield** : activer, renseigner
   l'URL de l'API et la clé générée à l'étape 2.

## Déroulé de la démonstration

### Étape 1 — Créer une facture dans Odoo

Dans Odoo 19, créer une facture client (Comptabilité > Clients >
Factures > Créer), renseigner un client et une ligne de facturation,
enregistrer (sans forcément la valider).

### Étape 2 — Constater l'événement dans Audit Shield

Dans le dashboard Audit Shield, onglet **Événements** : l'opération de
création apparaît quasi instantanément (le connecteur Odoo transmet
l'événement de façon synchrone à l'enregistrement). Cliquer dessus pour
voir le détail : source, utilisateur, horodatage, et le hash de
l'événement chaîné au précédent.

### Étape 3 — Modifier la facture

Retourner dans Odoo, modifier le montant ou le partenaire de la facture,
enregistrer.

### Étape 4 — Constater la nouvelle trace

Rafraîchir la liste des événements dans Audit Shield : un nouvel événement
`UPDATE` apparaît, avec le détail des champs modifiés (colonnes "Avant" /
"Après"). Cliquer sur "Voir l'historique complet de cet enregistrement"
pour voir la timeline complète de cette facture (création puis
modification, avec leurs hash respectifs).

### Étape 5 — Valider la facture (optionnel)

Comptabiliser la facture dans Odoo (bouton "Valider"). Un événement
`VALIDATE` apparaît dans Audit Shield, montrant le changement de statut
(`draft` → `posted`).

### Étape 6 — Vérifier l'intégrité de la chaîne

Onglet **Intégrité** du dashboard : cliquer sur "Lancer la vérification".
Audit Shield relit l'intégralité du registre depuis le disque et recalcule
chaque hash : le résultat "Chaîne intègre" confirme qu'aucun événement n'a
été altéré depuis son enregistrement.

### Étape 7 — Démontrer la détection d'altération (optionnel, pour aller plus loin)

Pour montrer que la vérification n'est pas cosmétique, il est possible de
modifier manuellement un octet du fichier `backend/data/ledger.jsonl` (par
exemple changer un montant) puis de relancer la vérification : le résultat
passe à "Chaîne compromise", avec l'indication précise de l'événement où
la rupture a été détectée.

```bash
# Exemple : altérer le premier événement du registre
python3 -c "
import json
lines = [l for l in open('backend/data/ledger.jsonl').readlines() if l.strip()]
e = json.loads(lines[0])
e['newValue']['amount_total'] = 999999
lines[0] = json.dumps(e) + '\n'
open('backend/data/ledger.jsonl', 'w').writelines(lines)
"
```

Puis relancer la vérification dans le dashboard : elle doit signaler la
rupture précisément sur cet événement. **Ne pas oublier de restaurer une
sauvegarde propre du fichier après la démonstration.**

## Ce que la démonstration met en évidence

- Odoo reste le système opérationnel : aucune saisie manuelle dans Audit
  Shield, tout provient d'événements réels.
- La transmission est quasi temps réel et n'impacte pas l'expérience
  utilisateur dans Odoo.
- L'historique d'un objet métier est reconstituable indépendamment de
  l'ERP.
- L'intégrité de la chaîne est vérifiable à la demande, et toute
  altération — même minime — est détectée et localisée précisément.
