import logging

from odoo import api, models

from ..utils.client import send_event

_logger = logging.getLogger(__name__)


class AuditShieldMixin(models.AbstractModel):
    """Mixin de traçabilité vers Audit Shield.

    Un modèle qui hérite de ce mixin voit ses créations, modifications et
    suppressions transmises automatiquement à Audit Shield. Les modèles
    concernés surchargent `_audit_shield_tracked_fields()` pour choisir les
    champs à observer, et `_audit_shield_record_label()` pour définir
    l'identifiant métier lisible qui apparaîtra dans le registre d'audit
    (ex: le numéro de facture plutôt que l'ID technique Odoo).
    """

    _name = "audit.shield.mixin"
    _description = "Audit Shield - Mixin de traçabilité"

    # --- À surcharger par les modèles concrets -----------------------------

    def _audit_shield_tracked_fields(self):
        """Liste des champs dont la valeur est capturée dans les événements."""
        return []

    def _audit_shield_record_label(self):
        """Identifiant transmis à Audit Shield comme `recordId`.

        Choix volontaire : on utilise l'ID technique Odoo (stable dès la
        création) plutôt que le numéro métier (ex: le numéro de facture),
        car ce dernier n'est souvent attribué qu'à la validation (une
        facture brouillon a pour `name` la valeur "/" jusqu'à sa
        comptabilisation). Grouper l'historique d'un objet sur un
        identifiant qui peut changer — ou qui vaut "/" pour plusieurs
        brouillons distincts — casserait la traçabilité. Le numéro métier
        lisible est tout de même transmis dans les métadonnées de chaque
        événement (voir `_audit_shield_send`) pour rester lisible côté
        dashboard.
        """
        self.ensure_one()
        return str(self.id)

    # --- Helpers communs ----------------------------------------------------

    def _audit_shield_serialize(self, field_name):
        """Convertit la valeur d'un champ en une donnée JSON-sérialisable."""
        value = self[field_name]
        if isinstance(value, models.BaseModel):
            return {"id": value.id, "display_name": value.display_name} if value else None
        if value is False:
            # Odoo représente les champs booléens/vides par False plutôt que None.
            field = self._fields.get(field_name)
            if field and field.type in ("many2one", "date", "datetime", "char", "text"):
                return None
        return value

    def _audit_shield_snapshot(self):
        self.ensure_one()
        return {f: self._audit_shield_serialize(f) for f in self._audit_shield_tracked_fields()}

    def _audit_shield_state_snapshot(self):
        """Comme `_audit_shield_snapshot`, en ajoutant le champ `state` —
        utilisé par les événements de type VALIDATE (changement de statut)."""
        self.ensure_one()
        data = self._audit_shield_snapshot()
        if "state" in self._fields:
            data["state"] = self.state
        return data

    def _audit_shield_send(self, action, old_value, new_value, metadata=None):
        self.ensure_one()
        # Le numéro métier lisible (ex: numéro de facture) est toujours
        # inclus dans les métadonnées, même si l'identifiant de traçabilité
        # (recordId) est l'ID technique Odoo — voir _audit_shield_record_label.
        full_metadata = {"label": self.display_name, **(metadata or {})}
        try:
            send_event(
                env=self.env,
                model=self._name,
                record_id=self._audit_shield_record_label(),
                action=action,
                user=self.env.user.login,
                old_value=old_value,
                new_value=new_value,
                metadata=full_metadata,
            )
        except Exception:  # noqa: BLE001 - ne jamais faire échouer l'opération métier
            _logger.exception("Audit Shield : erreur inattendue lors de l'envoi de l'événement %s", action)

    # --- Interception des opérations CRUD -----------------------------------

    @api.model_create_multi
    def create(self, vals_list):
        records = super().create(vals_list)
        for record in records:
            record._audit_shield_send("CREATE", old_value=None, new_value=record._audit_shield_snapshot())
        return records

    def write(self, vals):
        tracked = self._audit_shield_tracked_fields()
        relevant = [f for f in tracked if f in vals]
        before_by_id = {}
        if relevant:
            before_by_id = {rec.id: {f: rec._audit_shield_serialize(f) for f in relevant} for rec in self}

        result = super().write(vals)

        if relevant:
            for rec in self:
                after = {f: rec._audit_shield_serialize(f) for f in relevant}
                before = before_by_id.get(rec.id, {})
                if after != before:
                    rec._audit_shield_send("UPDATE", old_value=before, new_value=after)
        return result

    def unlink(self):
        # Les enregistrements n'existent plus après super().unlink() : on
        # capture donc leur état juste avant suppression effective.
        snapshots = [
            (rec._audit_shield_record_label(), rec.display_name, rec._audit_shield_snapshot())
            for rec in self
        ]
        model_name = self._name
        env = self.env
        result = super().unlink()
        for record_id, display_name, snapshot in snapshots:
            send_event(
                env=env,
                model=model_name,
                record_id=record_id,
                action="DELETE",
                user=env.user.login,
                old_value=snapshot,
                new_value=None,
                metadata={"label": display_name},
            )
        return result
