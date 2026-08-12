{
    "name": "Audit Shield Connector",
    "version": "19.0.1.0.0",
    "summary": "Transmet les événements métiers (factures, achats, mouvements de stock) vers Audit Shield.",
    "description": """
Audit Shield Connector
=======================

Ce module capture les créations, modifications, suppressions et validations
sur les objets métiers suivants et les transmet à **Audit Shield**, une
plateforme indépendante de piste d'audit chaînée cryptographiquement :

- Factures et écritures comptables (`account.move`)
- Commandes d'achat (`purchase.order`)
- Mouvements de stock (`stock.picking`)

Odoo reste le système opérationnel : ce module ne modifie aucun comportement
métier existant. Il se contente d'observer les événements et de les envoyer,
de façon asynchrone du point de vue de l'utilisateur (un échec réseau ne
bloque jamais une opération Odoo), à l'API d'ingestion d'Audit Shield.

Configuration : Paramètres Généraux > section "Audit Shield".
""",
    "category": "Accounting/Audit",
    "author": "Audit Shield",
    "license": "LGPL-3",
    "depends": ["base", "account", "purchase", "stock"],
    "data": [
        "views/res_config_settings_views.xml",
    ],
    "installable": True,
    "application": False,
}
