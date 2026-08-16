import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { checkHealth, fetchStats } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function Login() {
  const { login, apiUrl: savedUrl } = useAuth();
  const [apiUrl, setApiUrl] = useState(savedUrl || "http://localhost:4000");
  const [adminToken, setAdminToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await checkHealth(apiUrl);
      // Le client HTTP lit les identifiants depuis localStorage : on les
      // écrit temporairement pour pouvoir valider le jeton avant de
      // confirmer la connexion dans le contexte React.
      localStorage.setItem("auditShield.apiUrl", apiUrl);
      localStorage.setItem("auditShield.adminToken", adminToken);
      await fetchStats();
      login(apiUrl, adminToken);
      navigate("/");
    } catch (err) {
      localStorage.removeItem("auditShield.apiUrl");
      localStorage.removeItem("auditShield.adminToken");
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-ink-950">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 dark:border-ink-700 dark:bg-ink-900">
        <div className="mb-6 text-center">
          <div className="text-3xl">🛡️</div>
          <h1 className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-100">Audit Shield</h1>
          <p className="mt-1 text-sm text-slate-500">
            Couche indépendante de confiance et d'intégrité
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">
              URL de l'API
            </label>
            <input
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="http://localhost:4000"
              className="w-full rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-600 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-100"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">
              Jeton d'administration
            </label>
            <input
              type="password"
              value={adminToken}
              onChange={(e) => setAdminToken(e.target.value)}
              placeholder="ADMIN_TOKEN"
              className="w-full rounded-md border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-600 dark:border-ink-600 dark:bg-ink-800 dark:text-slate-100"
              required
            />
          </div>
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}
