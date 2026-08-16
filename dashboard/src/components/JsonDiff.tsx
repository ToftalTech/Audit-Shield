function stringifyValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Comparaison champ par champ entre l'état avant et après un événement.
 * Les lignes dont la valeur diffère sont mises en évidence. */
export function JsonDiff({ oldValue, newValue }: { oldValue: unknown; newValue: unknown }) {
  const oldObj = (oldValue ?? {}) as Record<string, unknown>;
  const newObj = (newValue ?? {}) as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).sort();

  if (keys.length === 0) {
    return <p className="text-sm text-slate-500">Aucune donnée de champ associée à cet événement.</p>;
  }

  return (
    <table className="w-full text-left text-sm">
      <thead className="text-xs uppercase tracking-wide text-slate-500">
        <tr>
          <th className="px-3 py-2">Champ</th>
          <th className="px-3 py-2">Avant</th>
          <th className="px-3 py-2">Après</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200 dark:divide-ink-800">
        {keys.map((key) => {
          const before = stringifyValue(oldObj[key]);
          const after = stringifyValue(newObj[key]);
          const changed = before !== after;
          return (
            <tr key={key} className={changed ? "bg-amber-50 dark:bg-amber-950/30" : ""}>
              <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">{key}</td>
              <td className="px-3 py-2 text-slate-500">{before}</td>
              <td
                className={`px-3 py-2 ${
                  changed ? "font-medium text-slate-900 dark:text-slate-100" : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {after}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
