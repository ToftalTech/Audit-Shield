import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", label: "Vue d'ensemble", end: true },
  { to: "/events", label: "Événements" },
  { to: "/verify", label: "Intégrité" },
  { to: "/sources", label: "Sources" },
];

export function Nav() {
  const { apiUrl, logout } = useAuth();

  return (
    <header className="border-b border-ink-700 bg-ink-900">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <span className="text-lg">🛡️</span>
            <span className="font-semibold tracking-tight text-slate-100">Audit Shield</span>
          </div>
          <nav className="flex gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm transition-colors ${
                    isActive
                      ? "bg-ink-700 text-slate-50"
                      : "text-slate-400 hover:bg-ink-800 hover:text-slate-200"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-xs text-slate-500 sm:inline">{apiUrl}</span>
          <button
            onClick={logout}
            className="rounded-md border border-ink-600 px-3 py-1.5 text-sm text-slate-300 hover:bg-ink-800"
          >
            Déconnexion
          </button>
        </div>
      </div>
    </header>
  );
}
