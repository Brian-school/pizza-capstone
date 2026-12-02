// Order lifecycle (design doc, section 6). The screens only ever show what the service last
// returned, so what is on screen is what will be on the receipt.
//
//   New order        -> empty local order, no server call
//   First item added -> POST (the order is created); its id is kept in session storage
//   Later add/remove -> PUT with the COMPLETE item list (existing items keep their ids)
//   Confirm          -> receipt built from the last response; the draft id is forgotten
//   Cancel           -> DELETE, then forget the draft
//
// One request at a time: while one is running, other actions return false and do nothing.

export const DRAFT_KEY = 'ssgp.draftOrderId';

export const emptyOrder = () => ({ id: null, items: [], priceCents: 0, orderTime: null });

export function memoryStorage() {
  const map = new Map();
  return { get: (k) => map.get(k) ?? null, set: (k, v) => map.set(k, v), remove: (k) => map.delete(k) };
}

/** sessionStorage that never throws (private windows, blocked storage), with an in-memory fallback. */
export function safeSessionStorage() {
  const fallback = memoryStorage();
  const guard = (fn, alt) => {
    try {
      return fn();
    } catch {
      return alt();
    }
  };
  return {
    get: (k) => guard(() => globalThis.sessionStorage.getItem(k), () => fallback.get(k)),
    set: (k, v) => guard(() => globalThis.sessionStorage.setItem(k, v), () => fallback.set(k, v)),
    remove: (k) => guard(() => globalThis.sessionStorage.removeItem(k), () => fallback.remove(k)),
  };
}

export function createStore({ api, storage = memoryStorage() }) {
  let state = {
    active: false, // an order is being built
    order: emptyOrder(), // what the service last returned for it
    busy: false,
    busyOp: null, // which action is running, so its button can show a spinner
    error: null, // { kind, message, retry? }
    resume: null, // an unfinished order found at startup
    notice: null, // one-line confirmation for the home screen
  };
  const subscribers = new Set();

  const getState = () => state;
  function set(patch) {
    state = { ...state, ...patch };
    subscribers.forEach((fn) => fn(state));
  }
  function subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  /** Runs one service action, one at a time. Resolves true on success, false otherwise. */
  async function run(op, action) {
    if (state.busy) return false;
    set({ busy: true, busyOp: op, error: null });
    try {
      await action();
      set({ busy: false, busyOp: null });
      return true;
    } catch (err) {
      const idle = { busy: false, busyOp: null };
      if (err?.notFound && state.order.id) {
        // The service no longer has this order (for example it restarted).
        storage.remove(DRAFT_KEY);
        set({
          ...idle,
          order: emptyOrder(),
          error: {
            kind: 'notfound',
            message: 'The order service no longer has this order, so the ticket was cleared. Add your items again.',
          },
        });
      } else {
        set({
          ...idle,
          error: {
            kind: err?.kind ?? 'api',
            message: err?.message || 'Something went wrong. Please try again.',
            retry: () => run(op, action),
          },
        });
      }
      return false;
    }
  }

  const adopt = (order) => {
    storage.set(DRAFT_KEY, order.id);
    set({ order });
  };

  return {
    getState,
    subscribe,

    /** Start an empty local order. Refused while an unfinished order is waiting to be resumed or discarded. */
    startOrder() {
      if (state.busy || state.resume) return false;
      set({ active: true, order: emptyOrder(), error: null, notice: null });
      return true;
    },

    addItems(items) {
      return run('add', async () => {
        const all = [...state.order.items, ...items];
        adopt(state.order.id ? await api.updateOrder(state.order.id, all) : await api.createOrder(all));
      });
    },

    removeItem(id) {
      return run(`remove:${id}`, async () => {
        const rest = state.order.items.filter((item) => item.id !== id);
        adopt(await api.updateOrder(state.order.id, rest));
      });
    },

    cancelOrder() {
      return run('cancel', async () => {
        if (state.order.id) await api.deleteOrder(state.order.id);
        storage.remove(DRAFT_KEY);
        set({ active: false, order: emptyOrder(), resume: null });
      });
    },

    /** Finish the order: returns it (for the receipt) and goes back to the idle state. */
    finishOrder(notice) {
      const order = state.order;
      storage.remove(DRAFT_KEY);
      set({ active: false, order: emptyOrder(), notice: notice ?? null });
      return order;
    },

    /** On startup: is the order we were building before a reload still on the service? */
    async checkResume() {
      const id = storage.get(DRAFT_KEY);
      if (!id || state.active) return true;
      return run('resume-check', async () => {
        const found = (await api.listOrders()).find((order) => order.id === id);
        if (found) set({ resume: found });
        else storage.remove(DRAFT_KEY);
      });
    },

    resumeDraft() {
      if (state.busy || !state.resume) return false;
      set({ active: true, order: state.resume, resume: null, error: null, notice: null });
      return true;
    },

    discardDraft() {
      return run('discard', async () => {
        await api.deleteOrder(state.resume.id);
        storage.remove(DRAFT_KEY);
        set({ resume: null });
      });
    },

    dismissError: () => set({ error: null }),
    dismissNotice: () => set({ notice: null }),
  };
}
