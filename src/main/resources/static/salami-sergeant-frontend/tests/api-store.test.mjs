import test from 'node:test';
import assert from 'node:assert/strict';

import { createOrdersClient, ApiError, NetworkError } from '../public/js/api/ordersClient.js';
import { createStore, memoryStorage, DRAFT_KEY, emptyOrder } from '../public/js/state/store.js';

// ---------- ordersClient with a fake fetch ----------

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)),
});

function clientWith(handler) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init, body: init.body ? JSON.parse(init.body) : undefined });
    return handler(calls.at(-1));
  };
  return { api: createOrdersClient({ fetchImpl }), calls };
}

test('client: create, update, list and delete hit the right paths with the right bodies', async () => {
  const wire = { id: 'o1', price: 1.5, orderTime: '2026-12-01T10:00:00', items: [{ id: 'k1', type: 'GARLIC_KNOT', price: 1.5 }] };
  const { api, calls } = clientWith((c) => (c.method === 'DELETE' ? reply(200) : c.method === 'GET' ? reply(200, [wire]) : reply(c.method === 'POST' ? 201 : 200, wire)));

  const created = await api.createOrder([{ kind: 'knot' }]);
  assert.equal(calls[0].url, '/api/v1/Orders');
  assert.equal(calls[0].method, 'POST');
  assert.deepEqual(calls[0].body, { items: [{ type: 'GARLIC_KNOT' }] });
  assert.deepEqual(created.items, [{ id: 'k1', priceCents: 150, kind: 'knot' }]);

  await api.updateOrder('o1', created.items);
  assert.equal(calls[1].url, '/api/v1/Orders/o1');
  assert.equal(calls[1].method, 'PUT');
  assert.deepEqual(calls[1].body, { items: [{ type: 'GARLIC_KNOT', id: 'k1' }] }, 'price is never sent');

  assert.equal((await api.listOrders())[0].id, 'o1');
  await api.deleteOrder('o1'); // empty 200 body is fine
  assert.equal(calls[3].method, 'DELETE');
});

test('client: error bodies', async () => {
  let next;
  const { api } = clientWith(() => next);

  next = reply(400, { errorMessage: 'must not be null' });
  await assert.rejects(api.createOrder([]), (e) => e instanceof ApiError && e.message === 'must not be null' && !e.notFound && e.status === 400);

  next = reply(400, { errorMessage: 'Order with ID "abc" not found.' });
  await assert.rejects(api.updateOrder('abc', []), (e) => e.notFound === true);

  next = reply(500, { timestamp: 'x', status: 500, error: 'Internal Server Error' });
  await assert.rejects(api.listOrders(), (e) => e.message === 'Something went wrong (status 500). Please try again.' && !e.hasServiceMessage);

  next = reply(502, '<html>bad gateway</html>');
  await assert.rejects(api.listOrders(), (e) => e.status === 502);
});

test('client: an unreachable service becomes a NetworkError', async () => {
  const api = createOrdersClient({ fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
  await assert.rejects(api.listOrders(), (e) => e instanceof NetworkError && /Can’t reach the kitchen/.test(e.message));
});

// ---------- store with a fake API ----------

function fakeApi() {
  const orders = new Map();
  const log = [];
  let n = 0;
  const price = (items) => items.reduce((sum, i) => sum + (i.kind === 'knot' ? 150 : i.kind === 'drink' ? 250 : 1200), 0);
  const stamp = () => ({ orderTime: `2026-12-01T10:00:${String(++n).padStart(2, '0')}` });
  const build = (id, items) => ({
    id,
    items: items.map((i) => ({ ...i, id: i.id ?? `item-${++n}`, priceCents: i.kind === 'knot' ? 150 : i.kind === 'drink' ? 250 : 1200 })),
    priceCents: price(items),
    ...stamp(),
  });
  const api = {
    log,
    orders,
    failNext: null,
    gate: null,
    async createOrder(items) {
      log.push(['POST', items.length]);
      if (api.failNext) throw api.failNext;
      const o = build(`order-${orders.size + 1}`, items);
      orders.set(o.id, o);
      return o;
    },
    async updateOrder(id, items) {
      log.push(['PUT', id, items.map((i) => i.id ?? null)]);
      if (api.gate) await api.gate;
      if (api.failNext) throw api.failNext;
      if (!orders.has(id)) throw Object.assign(new Error(`Order with ID "${id}" not found.`), { notFound: true, kind: 'api' });
      const o = build(id, items);
      orders.set(id, o);
      return o;
    },
    async deleteOrder(id) {
      log.push(['DELETE', id]);
      if (api.failNext) throw api.failNext;
      orders.delete(id);
    },
    async listOrders() {
      log.push(['GET']);
      if (api.failNext) throw api.failNext;
      return [...orders.values()];
    },
  };
  return api;
}

const knot = () => ({ kind: 'knot' });
const drink = () => ({ kind: 'drink', drinkChoice: 'SPRITE', drinkSize: 'SMALL' });

test('store: new order makes no server call; first add POSTs, later adds PUT the full list', async () => {
  const api = fakeApi();
  const storage = memoryStorage();
  const store = createStore({ api, storage });

  assert.equal(store.startOrder(), true);
  assert.deepEqual(api.log, []);
  assert.equal(store.getState().active, true);

  assert.equal(await store.addItems([knot()]), true);
  assert.deepEqual(api.log, [['POST', 1]]);
  const first = store.getState().order;
  assert.equal(storage.get(DRAFT_KEY), first.id);

  assert.equal(await store.addItems([drink(), drink()]), true);
  const put = api.log.at(-1);
  assert.equal(put[0], 'PUT');
  assert.equal(put[2].length, 3, 'the complete list is sent');
  assert.equal(put[2][0], first.items[0].id, 'the existing item keeps its id');
  assert.deepEqual(put[2].slice(1), [null, null], 'new items have no id');
  assert.equal(store.getState().order.items.length, 3);
  assert.equal(store.getState().order.priceCents, 150 + 250 + 250);
});

test('store: remove sends the list without the item, and the last item can go too', async () => {
  const api = fakeApi();
  const store = createStore({ api });
  store.startOrder();
  await store.addItems([knot(), drink()]);
  const [a, b] = store.getState().order.items;
  await store.removeItem(a.id);
  assert.deepEqual(api.log.at(-1)[2], [b.id]);
  await store.removeItem(b.id);
  assert.deepEqual(api.log.at(-1)[2], []);
  assert.equal(store.getState().order.items.length, 0);
});

test('store: only one request at a time', async () => {
  const api = fakeApi();
  const store = createStore({ api });
  store.startOrder();
  await store.addItems([knot()]);
  let release;
  api.gate = new Promise((r) => (release = r));
  const slow = store.addItems([drink()]);
  assert.equal(store.getState().busy, true);
  assert.equal(store.getState().busyOp, 'add');
  assert.equal(await store.addItems([drink()]), false, 'second add is ignored while busy');
  assert.equal(await store.cancelOrder(), false);
  release();
  assert.equal(await slow, true);
  assert.equal(store.getState().busy, false);
  assert.equal(store.getState().order.items.length, 2, 'only one drink was added');
});

test('store: a failed save leaves the order as it was and offers a retry', async () => {
  const api = fakeApi();
  const store = createStore({ api });
  store.startOrder();
  await store.addItems([knot()]);
  const before = store.getState().order;

  api.failNext = Object.assign(new Error('Can’t reach the kitchen. Check that the order service is running.'), { kind: 'network' });
  assert.equal(await store.addItems([drink()]), false);
  assert.equal(store.getState().order, before);
  assert.equal(store.getState().error.kind, 'network');
  assert.match(store.getState().error.message, /kitchen/);

  api.failNext = null;
  assert.equal(await store.getState().error.retry(), true);
  assert.equal(store.getState().error, null);
  assert.equal(store.getState().order.items.length, 2);
});

test('store: an order the service lost is cleared and the draft forgotten', async () => {
  const api = fakeApi();
  const storage = memoryStorage();
  const store = createStore({ api, storage });
  store.startOrder();
  await store.addItems([knot()]);
  api.orders.clear(); // the service restarted

  assert.equal(await store.addItems([drink()]), false);
  const s = store.getState();
  assert.equal(s.error.kind, 'notfound');
  assert.equal(s.error.retry, undefined);
  assert.equal(s.order.id, null);
  assert.deepEqual(s.order.items, []);
  assert.equal(s.active, true, 'still building: the next add creates a fresh order');
  assert.equal(storage.get(DRAFT_KEY), null);
  assert.equal(await store.addItems([knot()]), true);
  assert.equal(api.log.at(-1)[0], 'POST');
});

test('store: cancel deletes on the service and forgets the draft; an unsaved order needs no call', async () => {
  const api = fakeApi();
  const storage = memoryStorage();
  const store = createStore({ api, storage });

  store.startOrder();
  assert.equal(await store.cancelOrder(), true);
  assert.deepEqual(api.log, [], 'nothing to delete yet');
  assert.equal(store.getState().active, false);

  store.startOrder();
  await store.addItems([knot()]);
  const id = store.getState().order.id;
  assert.equal(await store.cancelOrder(), true);
  assert.deepEqual(api.log.at(-1), ['DELETE', id]);
  assert.equal(api.orders.has(id), false);
  assert.equal(storage.get(DRAFT_KEY), null);
  assert.deepEqual(store.getState().order, emptyOrder());
});

test('store: a failed cancel stays on the order', async () => {
  const api = fakeApi();
  const store = createStore({ api });
  store.startOrder();
  await store.addItems([knot()]);
  api.failNext = Object.assign(new Error('boom'), { kind: 'api' });
  assert.equal(await store.cancelOrder(), false);
  assert.equal(store.getState().active, true);
  assert.equal(store.getState().order.items.length, 1);
});

test('store: finishing returns the order for the receipt and forgets the draft', async () => {
  const api = fakeApi();
  const storage = memoryStorage();
  const store = createStore({ api, storage });
  store.startOrder();
  await store.addItems([knot()]);
  const finished = store.finishOrder('Receipt saved as 20261201-100001.txt');
  assert.equal(finished.items.length, 1);
  assert.equal(store.getState().active, false);
  assert.equal(store.getState().notice, 'Receipt saved as 20261201-100001.txt');
  assert.equal(storage.get(DRAFT_KEY), null);
  assert.equal(api.orders.size, 1, 'a finished order stays on the service as history');
});

test('store: resume, discard, and a draft the service no longer has', async () => {
  const api = fakeApi();
  const storage = memoryStorage();
  const first = createStore({ api, storage });
  first.startOrder();
  await first.addItems([knot(), drink()]);
  const id = first.getState().order.id;

  // page reload: a new store, same session storage
  const second = createStore({ api, storage });
  await second.checkResume();
  assert.equal(second.getState().resume.id, id);
  assert.equal(second.startOrder(), false, 'must resume or discard first');
  assert.equal(second.resumeDraft(), true);
  assert.equal(second.getState().active, true);
  assert.equal(second.getState().order.items.length, 2);

  // another reload, then discard
  const third = createStore({ api, storage });
  await third.checkResume();
  assert.equal(await third.discardDraft(), true);
  assert.equal(api.orders.has(id), false);
  assert.equal(storage.get(DRAFT_KEY), null);
  assert.equal(third.getState().resume, null);

  // a stale id is dropped quietly
  storage.set(DRAFT_KEY, 'gone');
  const fourth = createStore({ api, storage });
  await fourth.checkResume();
  assert.equal(fourth.getState().resume, null);
  assert.equal(storage.get(DRAFT_KEY), null);
  assert.equal(fourth.getState().error, null);
});

test('store: subscribers hear about every change', async () => {
  const api = fakeApi();
  const store = createStore({ api });
  const seen = [];
  const off = store.subscribe((s) => seen.push(s.busy));
  store.startOrder();
  await store.addItems([knot()]);
  off();
  // start of the new order (idle), request starts (busy), saved order arrives (busy), request done (idle)
  assert.deepEqual(seen, [false, true, true, false]);
});
