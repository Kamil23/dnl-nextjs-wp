// Client-side shopping list persisted in localStorage. A custom event keeps
// the header badge and the list page in sync within the tab.
//
// Every list is a live shared session (Apple-style: the link is the access
// model). The session is created lazily on the first mutation, so bots and
// idle visitors never touch the database; until then the list is purely
// local. localStorage stays the single source the badge reads from, and
// doubles as the offline cache - if the server session expires, the list
// quietly recreates it from the cached items.
//
// Ops reach the server through a durable outbox (lib/list-outbox.ts):
// queued in localStorage, delivered in order with retries, and re-applied
// on top of every server snapshot until confirmed - so a tick made in a
// shop with no signal survives until the connection comes back.

import {
  applyOp,
  migrateList,
  sortForDisplay,
  type ListOp,
  type NewShoppingItem,
  type ShoppingItem,
} from "./shopping-list-ops";
import {
  createSharedList,
  forgetList,
  getSharedListId,
  setSharedListId,
} from "./shared-list";
import { enqueue, flush, listsWithPending, pending, rebase } from "./list-outbox";

export type { ShoppingItem, NewShoppingItem };

const KEY = "dnl-shopping-list";
export const SHOPPING_EVENT = "dnl-shopping-changed";

export function newItemId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `it-${Math.random().toString(36).slice(2)}`;
}

export function readList(): ShoppingItem[] {
  try {
    return migrateList(JSON.parse(localStorage.getItem(KEY) || "[]"));
  } catch {
    return [];
  }
}

function write(list: ShoppingItem[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(SHOPPING_EVENT));
}

// Create the server session for the current list exactly once. Mutations
// that race the create call are synced afterwards with one replaceAll.
let createPromise: Promise<string> | null = null;
export function ensureSession(): Promise<string> {
  const existing = getSharedListId();
  if (existing) return Promise.resolve(existing);
  if (!createPromise) {
    const snapshot = readList();
    createPromise = createSharedList(snapshot)
      .then(({ id }) => {
        setSharedListId(id);
        clearNeedsSession();
        const current = readList();
        if (JSON.stringify(current) !== JSON.stringify(snapshot)) {
          queueOp(id, { op: "replaceAll", items: current });
        }
        // Lets open pages notice the new session and subscribe
        window.dispatchEvent(new Event(SHOPPING_EVENT));
        return id;
      })
      .finally(() => {
        createPromise = null;
      });
  }
  return createPromise;
}

export function mutate(op: ListOp): ShoppingItem[] {
  const next = applyOp(readList(), op);
  write(next);
  const sharedId = getSharedListId();
  if (sharedId) {
    queueOp(sharedId, op);
  } else {
    // First mutation brings the session to life; the create payload (or
    // the follow-up replaceAll) carries this op's effect. Offline, the
    // create fails - remember to retry it once the connection is back.
    markNeedsSession();
    ensureSession().catch(() => scheduleRetry());
  }
  return next;
}

// Queue an op for a list's server session and start delivering it
export function queueOp(listId: string, op: ListOp) {
  enqueue(listId, op);
  syncNow();
}

// Server snapshot -> local cache, with my unconfirmed ops re-applied on
// top (no re-broadcast). `listId` = the list the snapshot belongs to.
export function mirrorSharedList(list: ShoppingItem[], listId: string | null = getSharedListId()) {
  write(rebase(list, pending(listId)));
}

// ── Delivery scheduling ─────────────────────────────────────────────────

const NEEDS_SESSION_KEY = "dnl-list-needs-session";
function markNeedsSession() {
  try {
    localStorage.setItem(NEEDS_SESSION_KEY, "1");
  } catch {}
}
function clearNeedsSession() {
  try {
    localStorage.removeItem(NEEDS_SESSION_KEY);
  } catch {}
}
function needsSession(): boolean {
  try {
    return localStorage.getItem(NEEDS_SESSION_KEY) === "1" && !getSharedListId() && readList().length > 0;
  } catch {
    return false;
  }
}

// Back off while the network is down: 2 s, 5 s, 10 s, then every 30 s.
// 'online' / tab focus / SSE reconnect trigger an immediate attempt anyway.
const BACKOFF = [2000, 5000, 10000, 30000];
let attempt = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRetry() {
  if (retryTimer || typeof window === "undefined") return;
  const delay = BACKOFF[Math.min(attempt, BACKOFF.length - 1)];
  attempt++;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    syncNow();
  }, delay);
}

// Flush every list that has queued ops (also lists you've since switched
// away from) and create a session the offline-made list never got
export async function syncNow(): Promise<void> {
  if (typeof window === "undefined") return;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  let needRetry = false;

  if (needsSession()) {
    try {
      await ensureSession();
    } catch {
      needRetry = true;
    }
  }

  for (const listId of listsWithPending()) {
    const res = await flush(listId);
    if (res.status === "retry") needRetry = true;
    // Confirmed state for the open list: re-render from the server's answer
    // (rebased on whatever is still queued) so merged quantities etc. match
    if (res.data && listId === getSharedListId()) mirrorSharedList(res.data, listId);
    if (res.status === "gone" && listId === getSharedListId()) {
      // Session expired server-side (60-day TTL). The local cache already
      // contains every queued change - recreate a session from it.
      forgetList(listId);
      markNeedsSession();
      window.dispatchEvent(new Event(SHOPPING_EVENT));
      try {
        await ensureSession();
      } catch {
        needRetry = true;
      }
    }
  }

  if (needRetry) scheduleRetry();
  else attempt = 0;
}

// Wire the triggers once per page load
let started = false;
export function startListSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("online", () => syncNow());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncNow();
  });
  syncNow();
}

// Adding a recipe replaces its previous items (re-add = updated servings)
export function addRecipeItems(
  recipe: { id: number; title: string; uri: string },
  lines: string[]
) {
  mutate({
    op: "addItems",
    replaceRecipeId: recipe.id,
    items: lines.map((title) => ({ id: newItemId(), title, recipe })),
  });
}

export function addItem(title: string) {
  mutate({ op: "addItems", items: [{ id: newItemId(), title }] });
}

export function itemCount(): number {
  return readList().length;
}

export { sortForDisplay };
