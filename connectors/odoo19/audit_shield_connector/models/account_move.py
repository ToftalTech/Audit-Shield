from odoo import models


class AccountMove(models.Model):
    _name = "account.move"
    _inherit = ["account.move", "audit.shield.mixin"]

    def _audit_shield_tracked_fields(self):
        return ["partner_id", "invoice_date", "amount_total", "currency_id", "ref", "journal_id"]

    def action_post(self):
        """Validation d'une facture / écriture comptable : passage à l'état
        "posted". C'est l'action de "validation" que la note de cadrage du
        projet distingue de la simple modification."""
        before = {rec.id: rec._audit_shield_state_snapshot() for rec in self}
        result = super().action_post()
        for rec in self:
            after = rec._audit_shield_state_snapshot()
            if after != before.get(rec.id):
                rec._audit_shield_send("VALIDATE", old_value=before.get(rec.id), new_value=after)
        return result
