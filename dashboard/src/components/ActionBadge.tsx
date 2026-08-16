import { AuditAction } from "../api/types";

const styles: Record<AuditAction, string> = {
  CREATE: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800",
  UPDATE: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-800",
  DELETE: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-400 dark:border-rose-800",
  VALIDATE: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-400 dark:border-sky-800",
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
