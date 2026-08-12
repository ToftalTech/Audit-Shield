from odoo import fields, models


class ResConfigSettings(models.TransientModel):
    _inherit = "res.config.settings"

    audit_shield_enabled = fields.Boolean(
        string="Activer la transmission vers Audit Shield",
        config_parameter="audit_shield.enabled",
    )
    audit_shield_url = fields.Char(
        string="URL de l'API Audit Shield",
        config_parameter="audit_shield.url",
        help="URL de base d'Audit Shield Core, ex: https://audit-shield.exemple.com",
    )
    audit_shield_api_key = fields.Char(
        string="Clé API Audit Shield",
        config_parameter="audit_shield.api_key",
        help="Clé fournie à la création de la source dans Audit Shield "
        "(commande `npm run source:create` côté Audit Shield Core).",
    )
    audit_shield_timeout = fields.Integer(
        string="Délai d'attente (secondes)",
        config_parameter="audit_shield.timeout",
        default=5,
    )
