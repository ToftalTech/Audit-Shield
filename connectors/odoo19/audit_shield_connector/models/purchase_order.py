from odoo import models


class PurchaseOrder(models.Model):
    _name = "purchase.order"
    _inherit = ["purchase.order", "audit.shield.mixin"]

    def _audit_shield_tracked_fields(self):
        return ["partner_id", "date_order", "amount_total", "currency_id", "date_planned"]

    def button_confirm(self):
        """Validation d'une commande d'achat (passage à l'état "purchase")."""
        before = {rec.id: rec._audit_shield_state_snapshot() for rec in self}
        result = super().button_confirm()
        for rec in self:
            after = rec._audit_shield_state_snapshot()
            if after != before.get(rec.id):
                rec._audit_shield_send("VALIDATE", old_value=before.get(rec.id), new_value=after)
        return result
