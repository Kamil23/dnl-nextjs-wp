import { beforeEach, describe, expect, it } from "vitest";
import { clear, enqueue, flush, pending, rebase, type QueuedOp, type SendResult, type Transport } from "../list-outbox";
import { applyOp, type ListOp, type ShoppingItem } from "../shopping-list-ops";
import { markApplied, wasApplied } from "../server/applied-ops";

// In-memory stand-in for localStorage
function memoryStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

const item = (id: string, title: string, checked = false): ShoppingItem => ({ id, title, checked });

// A fake server that behaves like PATCH /api/lista/[id]: applies ops under
// a "lock", honours X-Op-Id dedupe, and can be switched offline
function fakeServer(initial: ShoppingItem[], listId = "L1") {
  let data = initial;
  let offline = false;
  let loseResponses = false;
  const transport: Transport = async (id, q): Promise<SendResult> => {
    if (id !== listId) return { status: "gone" };
    if (offline) return { status: "retry" };
    if (!wasApplied(id, q.opId)) {
      data = applyOp(data, q.op);
      markApplied(id, q.opId);
    }
    // Applied on the server, but the answer never reaches the phone
    if (loseResponses) return { status: "retry" };
    return { status: "ok", data };
  };
  return {
    transport,
    get data() {
      return data;
    },
    setOffline: (v: boolean) => (offline = v),
    setLoseResponses: (v: boolean) => (loseResponses = v),
  };
}

let store: ReturnType<typeof memoryStore>;
beforeEach(() => {
  store = memoryStore();
});

describe("list outbox", () => {
  it("keeps an offline tick visible when a stale server snapshot arrives", () => {
    const server = [item("a", "Mleko"), item("b", "Chleb")];
    const tick: ListOp = { op: "toggleItem", id: "a", checked: true };
    enqueue("L1", tick, store);

    // SSE reconnect delivers the server state, which doesn't know the tick yet
    const shown = rebase(server, pending("L1", store));
    expect(shown.find((i) => i.id === "a")?.checked).toBe(true);
    expect(shown.find((i) => i.id === "b")?.checked).toBe(false);
  });

  it("delivers queued ops in order once the connection is back", async () => {
    const srv = fakeServer([item("a", "Mleko"), item("b", "Chleb")]);
    srv.setOffline(true);
    enqueue("L1", { op: "toggleItem", id: "a", checked: true }, store);
    enqueue("L1", { op: "addItems", items: [{ id: "c", title: "Jajka" }] }, store);
    enqueue("L1", { op: "updateItem", id: "c", title: "Jajka x10" }, store);

    const offlineRun = await flush("L1", srv.transport, store);
    expect(offlineRun.status).toBe("retry");
    expect(pending("L1", store)).toHaveLength(3);

    srv.setOffline(false);
    const res = await flush("L1", srv.transport, store);
    expect(res.status).toBe("empty");
    expect(pending("L1", store)).toHaveLength(0);
    // the edit needed the add before it - order preserved
    expect(srv.data.find((i) => i.id === "c")?.title).toBe("Jajka x10");
    expect(srv.data.find((i) => i.id === "a")?.checked).toBe(true);
    expect(res.data).toEqual(srv.data);
  });

  it("does not apply a retried op twice when the response was lost", async () => {
    const srv = fakeServer([item("a", "200 g twarogu")], "L2");
    // addItems merges quantities - the one op that is not naturally idempotent
    enqueue("L2", { op: "addItems", items: [{ id: "n1", title: "250 g twarogu" }] }, store);

    srv.setLoseResponses(true);
    await flush("L2", srv.transport, store);
    expect(pending("L2", store)).toHaveLength(1); // phone thinks it failed
    const afterFirst = srv.data;
    expect(afterFirst[0].title).toBe("450 g twarogu"); // 200 + 250 merged once

    srv.setLoseResponses(false);
    await flush("L2", srv.transport, store);
    expect(pending("L2", store)).toHaveLength(0);
    expect(srv.data).toEqual(afterFirst); // the retry was a no-op, not 700 g
  });

  it("drops ops the server rejects and continues with the rest", async () => {
    const calls: QueuedOp[] = [];
    const transport: Transport = async (_id, q) => {
      calls.push(q);
      return q.op.op === "updateItem" ? { status: "invalid" } : { status: "ok" };
    };
    enqueue("L3", { op: "updateItem", id: "x", title: "" }, store);
    enqueue("L3", { op: "removeItem", id: "y" }, store);
    const res = await flush("L3", transport, store);
    expect(res.status).toBe("empty");
    expect(calls.map((c) => c.op.op)).toEqual(["updateItem", "removeItem"]);
  });

  it("clears the queue of a list that no longer exists", async () => {
    const transport: Transport = async () => ({ status: "gone" });
    enqueue("L4", { op: "removeItem", id: "a" }, store);
    const res = await flush("L4", transport, store);
    expect(res.status).toBe("gone");
    expect(pending("L4", store)).toHaveLength(0);
  });

  it("keeps queues of different lists apart", () => {
    enqueue("A", { op: "removeItem", id: "1" }, store);
    enqueue("B", { op: "removeItem", id: "2" }, store);
    clear("A", store);
    expect(pending("A", store)).toHaveLength(0);
    expect(pending("B", store)).toHaveLength(1);
  });
});
