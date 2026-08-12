import { AuditAction } from "../api/types";

const styles: Record<AuditAction, string> = {
  CREATE: "bg-emerald-950 text-emerald-400 border-emerald-800",
  UPDATE: "bg-amber-950 text-amber-400 border-amber-800",
  DELETE: "bg-rose-950 text-rose-400 border-rose-800",
  VALIDATE: "bg-sky-950 text-sky-400 border-sky-800",
};

const labels: Record<AuditAction, string> = {
  CREATE: "Création",
  UPDATE: "Modification",
  DELETE: "Suppression",
  VALIDATE: "Validation",
};

export function ActionBadge({ action }: { action: AuditAction }) {
  return (
    <span className={`rounded border px-2 py-0.5 text-xs font-medium ${styles[action]}`}>
      {labels[action]}
    </span>
  );
}
