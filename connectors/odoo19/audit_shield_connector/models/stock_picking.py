from odoo import models


class StockPicking(models.Model):
    _name = "stock.picking"
    _inherit = ["stock.picking", "audit.shield.mixin"]

    def _audit_shield_tracked_fields(self):
        return ["partner_id", "scheduled_date", "origin", "location_id", "location_dest_id"]

    def button_validate(self):
        """Validation d'un mouvement de stock (transfert effectif)."""
        before = {rec.id: rec._audit_shield_state_snapshot() for rec in self}
        result = super().button_validate()
        # button_validate() peut renvoyer une action de type wizard (ex :
        # reliquat de livraison partielle) sans que l'état ait réellement
        # changé : on ne journalise que si le picking est effectivement passé
        # à un nouvel état.
        for rec in self:
            after = rec._audit_shield_state_snapshot()
            if after != before.get(rec.id):
                rec._audit_shield_send("VALIDATE", old_value=before.get(rec.id), new_value=after)
        return result
