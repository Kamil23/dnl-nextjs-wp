// Op ids the server has already applied, per list - makes outbox retries
// idempotent. A client whose PATCH succeeded but whose response got lost
// (typical in a shop with one bar of signal) resends the same op; without
// this, a re-sent addItems would merge its quantity into the row twice.
//
// In-memory on purpose, same single-process assumption as list-bus.ts: a
// retry normally arrives seconds to minutes later; only a server restart in
// that window could let a duplicate through, and every op except an
// addItems merge is idempotent anyway.

const PER_LIST = 300;
const MAX_LISTS = 5000;

const globalForOps = globalThis as unknown as { appliedOps?: Map<string, string[]> };
const store: Map<string, string[]> = globalForOps.appliedOps ?? new Map();
globalForOps.appliedOps = store;

export function wasApplied(listId: string, opId: string): boolean {
  return store.get(listId)?.includes(opId) ?? false;
}

export function markApplied(listId: string, opId: string) {
  const ids = store.get(listId) ?? [];
  ids.push(opId);
  if (ids.length > PER_LIST) ids.splice(0, ids.length - PER_LIST);
  // re-insert = most recently used at the end of the Map
  store.delete(listId);
  store.set(listId, ids);
  while (store.size > MAX_LISTS) store.delete(store.keys().next().value as string);
}
