"""Client HTTP pour transmettre des événements à Audit Shield Core.

Principe de conception important : Audit Shield est une couche
d'observation indépendante, pas un système transactionnel dont Odoo dépend.
Un incident réseau ou une indisponibilité d'Audit Shield ne doit donc
JAMAIS empêcher un utilisateur de facturer, d'acheter ou de livrer dans
Odoo — les erreurs de transmission sont journalisées (log) et avalées.

Limite connue du MVP : un échec ponctuel n'est pas rejoué automatiquement
(pas de file d'attente / retry). Une évolution possible est de déporter
l'envoi dans une file de jobs Odoo (`queue_job`) ou un cron de rattrapage —
voir docs/ROADMAP.md à la racine du projet.
"""
import hashlib
import hmac
import json
import logging

import requests

_logger = logging.getLogger(__name__)

DEFAULT_TIMEOUT = 5


def _get_config(env):
    icp = env["ir.config_parameter"].sudo()
    return {
        "enabled": icp.get_param("audit_shield.enabled", "False") == "True",
        "url": (icp.get_param("audit_shield.url", "") or "").strip(),
        "api_key": (icp.get_param("audit_shield.api_key", "") or "").strip(),
        "timeout": int(icp.get_param("audit_shield.timeout", str(DEFAULT_TIMEOUT)) or DEFAULT_TIMEOUT),
    }


def _sign(api_key, body):
    return hmac.new(api_key.encode("utf-8"), body.encode("utf-8"), hashlib.sha256).hexdigest()


def send_event(env, model, record_id, action, user, old_value=None, new_value=None, metadata=None):
    """Transmet un événement métier à Audit Shield.

    :param env: environnement Odoo (self.env), utilisé pour lire la
        configuration système (ir.config_parameter).
    :param model: nom technique du modèle Odoo (ex: "account.move").
    :param record_id: identifiant métier lisible (ex: "INV/2026/00042").
    :param action: "CREATE", "UPDATE", "DELETE" ou "VALIDATE".
    :param user: login de l'utilisateur Odoo à l'origine de l'action.
    :param old_value: snapshot des champs suivis avant l'action (ou None).
    :param new_value: snapshot des champs suivis après l'action (ou None).
    :param metadata: informations complémentaires libres (dict).
    """
    config = _get_config(env)
    if not config["enabled"]:
        return
    if not config["url"] or not config["api_key"]:
        _logger.warning(
            "Audit Shield : envoi ignoré pour %s/%s — URL ou clé API non configurée "
            "(Paramètres Généraux > Audit Shield).",
            model,
            record_id,
        )
        return

    payload = {
        "model": model,
        "recordId": str(record_id),
        "action": action,
        "user": user,
        "oldValue": old_value,
        "newValue": new_value,
        "metadata": metadata or {},
    }
    body = json.dumps(payload, default=str, sort_keys=True)
    signature = _sign(config["api_key"], body)

    try:
        response = requests.post(
            f"{config['url'].rstrip('/')}/api/v1/events",
            data=body.encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {config['api_key']}",
                "X-Signature": signature,
            },
            timeout=config["timeout"],
        )
        if response.status_code >= 400:
            _logger.warning(
                "Audit Shield : échec de l'envoi de l'événement %s/%s (HTTP %s) : %s",
                model,
                record_id,
                response.status_code,
                response.text[:500],
            )
    except requests.RequestException as exc:
        _logger.warning(
            "Audit Shield : impossible de contacter %s pour l'événement %s/%s : %s",
            config["url"],
            model,
            record_id,
            exc,
        )
