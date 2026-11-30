// Durable outbox for shared-list ops - the offline fix.
//
// Before: every op was PATCHed exactly once, fire-and-forget. In a shop with
// no signal the request failed silently, and when the connection came back
// the SSE "list" snapshot overwrote the local cache - the tick was gone.
//
// Now every op is queued in localStorage (survives reloads and killed tabs)
// and delivered in order, one at a time, until the server acknowledges it.
// Server snapshots are REBASED: pending ops are re-applied on top of the
// snapshot, so local changes stay visible until they are confirmed. Each op
// carries an id the server remembers, so a retry after a lost response is
// not applied twice (matters for addItems, which merges quantities).

import { applyOp, type ListOp, type ShoppingItem } from "./shopping-list-ops";

export type QueuedOp = { opId: string; op: ListOp };
type Outbox = Record<string, QueuedOp[]>;

export const OUTBOX_EVENT = "dnl-outbox-changed";
const KEY = "dnl-list-outbox";
// A list can't hold more than 400 items; 500 queued ops is far beyond any
// real offline session and keeps a runaway client from filling storage
const MAX_QUEUE = 500;

type Store = Pick<Storage, "getItem" | "setItem">;
const browserStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

function read(store: Store | null = browserStore()): Outbox {
  if (!store) return {};
  try {
    const raw = JSON.parse(store.getItem(KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

function save(box: Outbox, store: Store | null = browserStore()) {
  if (!store) return;
  for (const k of Object.keys(box)) if (!box[k]?.length) delete box[k];
  try {
    store.setItem(KEY, JSON.stringify(box));
  } catch {}
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OUTBOX_EVENT));
}

export function newOpId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function enqueue(listId: string, op: ListOp, store?: Store | null): QueuedOp {
  const box = read(store);
  const q: QueuedOp = { opId: newOpId(), op };
  box[listId] = [...(box[listId] ?? []), q].slice(-MAX_QUEUE);
  save(box, store);
  return q;
}

export function pending(listId: string | null, store?: Store | null): QueuedOp[] {
  return listId ? read(store)[listId] ?? [] : [];
}

export function listsWithPending(store?: Store | null): string[] {
  const box = read(store);
  return Object.keys(box).filter((k) => box[k]?.length);
}

// Remove by id (not index): another tab may have flushed in the meantime
export function drop(listId: string, opId: string, store?: Store | null) {
  const box = read(store);
  box[listId] = (box[listId] ?? []).filter((q) => q.opId !== opId);
  save(box, store);
}

export function clear(listId: string, store?: Store | null) {
  const box = read(store);
  delete box[listId];
  save(box, store);
}

// Server snapshot + my not-yet-confirmed ops = what I should see
export function rebase(server: ShoppingItem[], ops: QueuedOp[]): ShoppingItem[] {
  return ops.reduce((list, q) => applyOp(list, q.op), server);
}

// ── Delivery ────────────────────────────────────────────────────────────

// ok: applied (data = server state after it) · invalid: the server will
// never accept it (drop) · gone: the list no longer exists · retry: network
// or server trouble, keep it queued
export type SendResult =
  | { status: "ok"; data?: ShoppingItem[] }
  | { status: "invalid" }
  | { status: "gone" }
  | { status: "retry" };
export type Transport = (listId: string, q: QueuedOp) => Promise<SendResult>;

export const httpTransport: Transport = async (listId, q) => {
  // A flaky shop connection can hang a request for minutes - give up after
  // 15 s and let the scheduler retry
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
  try {
    const res = await fetch(`/api/lista/${listId}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-Op-Id": q.opId },
      body: JSON.stringify(q.op),
      signal: ctrl?.signal,
    });
    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      return { status: "ok", data: Array.isArray(body?.data) ? body.data : undefined };
    }
    if (res.status === 404) return { status: "gone" };
    if (res.status === 400 || res.status === 413 || res.status === 422) return { status: "invalid" };
    return { status: "retry" };
  } catch {
    return { status: "retry" };
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export type FlushResult = { status: "empty" | "gone" | "retry"; data?: ShoppingItem[] };

const inflight = new Map<string, Promise<FlushResult>>();

// Deliver the queue for one list, oldest first, stopping at the first op
// that must be retried (order matters: an edit after an add needs the add).
// Single-flight per list in this tab, Web Locks across tabs.
export function flush(listId: string, transport: Transport = httpTransport, store?: Store | null): Promise<FlushResult> {
  const running = inflight.get(listId);
  if (running) return running;

  const run = async (): Promise<FlushResult> => {
    let last: ShoppingItem[] | undefined;
    for (;;) {
      const [head] = pending(listId, store);
      if (!head) return { status: "empty", data: last };
      const res = await transport(listId, head);
      if (res.status === "ok" || res.status === "invalid") {
        drop(listId, head.opId, store);
        if (res.status === "ok" && res.data) last = res.data;
        continue;
      }
      if (res.status === "gone") {
        clear(listId, store);
        return { status: "gone" };
      }
      return { status: "retry", data: last };
    }
  };

  const locks = typeof navigator !== "undefined" ? (navigator as any).locks : null;
  const p = (locks?.request ? (locks.request(`dnl-outbox-${listId}`, run) as Promise<FlushResult>) : run()).finally(
    () => inflight.delete(listId)
  );
  inflight.set(listId, p);
  return p;
}
