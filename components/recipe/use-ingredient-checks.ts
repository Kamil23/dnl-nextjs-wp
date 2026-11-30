import { useCallback, useEffect, useState } from "react";

// Ingredient check-off shared by the ingredients card and cook mode: one
// localStorage entry per recipe (`dnl-ingredients-<slug>`, keys "group-item"),
// so a tick made in cook mode is still there on the recipe page and the next
// visit. A window event keeps both open components in sync live.
const EVENT = "dnl-ingredients-changed";

function read(storageKey: string): Record<string, boolean> {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export function useIngredientChecks(slug: string) {
  const storageKey = `dnl-ingredients-${slug}`;
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setChecked(read(storageKey));
    const onChange = (e: Event) => {
      if ((e as CustomEvent<string>).detail === storageKey) setChecked(read(storageKey));
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, [storageKey]);

  const toggle = useCallback(
    (key: string) => {
      // read-modify-write from storage, so two components never overwrite
      // each other's ticks with a stale copy
      const current = read(storageKey);
      const next = { ...current, [key]: !current[key] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      setChecked(next);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: storageKey }));
    },
    [storageKey]
  );

  return { checked, toggle };
}
