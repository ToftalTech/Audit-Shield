import { FormEvent, useEffect, useState } from "react";
import { createSource, fetchSources, revokeSource, rotateSourceKey } from "../api/client";
import { PublicSource } from "../api/types";

export function Sources() {
  const [sources, setSources] = useState<PublicSource[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState<{ name: string; apiKey: string } | null>(null);
  const [loading, setLoading] = useState(true);

  function reload() {
    setLoading(true);
    fetchSources()
      .then(setSources)
      .catch((err) => setError(err instanceof Error ? err.message : "Erreur de chargement."))
      .finally(() => setLoading(false));
  }

  useEffect(reload, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const { source, apiKey } = await createSource(name);
      setRevealedKey({ name: source.name, apiKey });
      setName("");
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer la source.");
    }
  }

  async function handleRotate(id: string, sourceName: string) {
    if (!confirm(`Régénérer la clé API de "${sourceName}" ? L'ancienne clé sera immédiatement invalidée.`)) return;
    try {
      const { apiKey } = await rotateSourceKey(id);
      setRevealedKey({ name: sourceName, apiKey });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de régénérer la clé.");
    }
  }

  async function handleRevoke(id: string, sourceName: string) {
    if (!confirm(`Révoquer la source "${sourceName}" ? Elle ne pourra plus transmettre d'événements.`)) return;
    try {
      await revokeSource(id);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de révoquer la source.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="mb-1 text-xl font-semibold text-slate-900 dark:text-slate-100">Sources connectées</h1>
      <p className="mb-6 text-sm text-slate-500">
        Les connecteurs (Odoo, futurs ERP...) autorisés à transmettre des événements à Audit
        Shield.
      </p>

      {revealedKey && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/50">
          <p className="font-medium text-amber-700 dark:text-amber-400">
            Clé API pour « {revealedKey.name} » — à copier maintenant
          </p>
          <p className="mt-1 text-sm text-amber-700/80 dark:text-amber-300/80">
            Elle ne sera plus jamais affichée. Renseignez-la dans la configuration du connecteur
            (ex: Paramètres Généraux &gt; Audit Shield, côté Odoo).
          </p>
          <code className="mt-3 block break-all rounded bg-white p-3 text-sm text-slate-800 dark:bg-ink-950 dark:text-slate-200">
            {revealedKey.apiKey}
          </code>
          <button
            onClick={() => setRevealedKey(null)}
            className="mt-3 rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 dark:border-ink-600 dark:text-slate-300 dark:hover:bg-ink-800"
          >
            J'ai copié la clé
          </button>
        </div>
      )}

      <form onSubmit={handleCreate} className="mb-6 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nom de la source (ex: Odoo 19 - Démo)"
          className="flex-1 rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-200 dark:placeholder:text-slate-600"
          required
          minLength={2}
        />
        <button
          type="submit"
          className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
        >
          Créer
        </button>
      </form>

      {error && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : (
        <ul className="space-y-3">
          {sources.map((source) => (
            <li
              key={source.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{source.name}</span>
                  {source.revoked && (
                    <span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-400">
                      Révoquée
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500">
                  {source.slug} · créée le {new Date(source.createdAt).toLocaleDateString("fr-FR")}
                </div>
              </div>
              {!source.revoked && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRotate(source.id, source.name)}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-ink-600 dark:text-slate-300 dark:hover:bg-ink-800"
                  >
                    Régénérer la clé
                  </button>
                  <button
                    onClick={() => handleRevoke(source.id, source.name)}
                    className="rounded-md border border-rose-200 px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950"
                  >
                    Révoquer
                  </button>
                </div>
              )}
            </li>
          ))}
          {sources.length === 0 && (
            <p className="text-sm text-slate-500">Aucune source enregistrée pour le moment.</p>
          )}
        </ul>
      )}
    </div>
  );
}
