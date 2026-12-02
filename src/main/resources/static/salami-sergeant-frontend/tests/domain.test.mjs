import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import * as catalog from '../public/js/domain/catalog.js';
import { encode, decode } from '../public/js/domain/masks.js';
import { pizzaCents, drinkCents, KNOT_CENTS, formatCents, pizzaCentsFromMasks } from '../public/js/domain/pricingMirror.js';
import { SIGNATURE_PIZZAS, pizzaFromSignature, blankPizza } from '../public/js/domain/signaturePizzas.js';
import { pizzaSummaryLine, pizzaHeadline } from '../public/js/domain/describe.js';
import { receiptFilename, formatReceipt } from '../public/js/domain/receipt.js';
import { displayTime, stampForFilename, sortKey } from '../public/js/domain/dates.js';
import { toRequestItem, fromResponseItem, fromResponseOrder, toRequestOrder, toCents } from '../public/js/api/adapters.js';

const { MEAT_KEYS, CHEESE_KEYS, TOPPING_KEYS } = catalog;

// ---------- masks ----------

test('masks: active bit is 1<<n, extra sets both bits', () => {
  assert.equal(encode(MEAT_KEYS, { PEPPERONI: 'on' }), 1);
  assert.equal(encode(MEAT_KEYS, { PEPPERONI: 'extra' }), 0x0001_0001);
  assert.equal(encode(MEAT_KEYS, { BACON: 'on' }), 1 << 10);
  assert.equal(encode(MEAT_KEYS, { BACON: 'extra' }), (1 << 10) | (1 << 26));
  assert.equal(encode(CHEESE_KEYS, { GOAT: 'extra' }), 0x0080_0080);
  // highest regular-topping bit is 28 and stays positive
  assert.equal(encode(TOPPING_KEYS, { ROASTED_RED_PEPPERS: 'extra' }), 0x1000_1000);
});

test('masks: encode/decode round-trips every topping, on and extra', () => {
  for (const keys of [MEAT_KEYS, CHEESE_KEYS, TOPPING_KEYS]) {
    for (const key of keys) {
      for (const pick of ['on', 'extra']) {
        assert.deepEqual(decode(keys, encode(keys, { [key]: pick })), { [key]: pick });
      }
    }
    const all = Object.fromEntries(keys.map((k, i) => [k, i % 2 ? 'extra' : 'on']));
    assert.deepEqual(decode(keys, encode(keys, all)), all);
  }
  assert.equal(encode(MEAT_KEYS, {}), 0);
  assert.deepEqual(decode(MEAT_KEYS, 0), {});
});

// ---------- catalog ----------

test('catalog: sizes of the lists match the design doc', () => {
  assert.equal(catalog.MEATS.length, 11);
  assert.equal(catalog.CHEESES.length, 8);
  assert.equal(catalog.TOPPINGS.length, 13);
  assert.equal(catalog.DRINK_CHOICES.length, 15);
  assert.equal(catalog.SAUCES.length, 5);
  assert.equal(catalog.CRUSTS.length, 2);
  for (const list of Object.values(catalog).filter(Array.isArray)) {
    assert.equal(new Set(list.map((x) => x.key ?? x)).size, list.length, 'no duplicate keys');
  }
});

// Optional: compare against the real backend enums. BACKEND_SRC=/path/to/pizza-capstone/src/main/java
test('catalog matches the backend enums (set BACKEND_SRC to run)', { skip: !process.env.BACKEND_SRC }, () => {
  const root = join(process.env.BACKEND_SRC, 'org/pluralsight/pizzacapstone/entity/items');
  const files = {
    CRUSTS: ['pizza/toppings/CrustType.java'],
    SAUCES: ['pizza/toppings/PizzaSauce.java'],
    SIZES: ['pizza/toppings/PizzaSize.java'],
    MEATS: ['pizza/toppings/Meats.java'],
    CHEESES: ['pizza/toppings/Cheeses.java'],
    TOPPINGS: ['pizza/toppings/RegularToppings.java'],
    DRINK_CHOICES: ['sides/drink/DrinkChoice.java'],
    DRINK_SIZES: ['sides/drink/DrinkSize.java'],
  };
  const maskLists = new Set(['MEATS', 'CHEESES', 'TOPPINGS']);
  for (const [name, [file]] of Object.entries(files)) {
    assert.ok(existsSync(join(root, file)), file);
    const src = readFileSync(join(root, file), 'utf8').replace(/\/\/.*$/gm, ''); // drop line comments
    const open = src.indexOf('{') + 1;
    // mask enums end their constants with ';', plain enums with the closing brace
    const close = maskLists.has(name) ? src.indexOf(';', open) : src.indexOf('}', open);
    const entries = [...src.slice(open, close).matchAll(/\b([A-Z][A-Z0-9_]+)\s*(?:\(\s*1\s*<<\s*(\d+)\s*\))?/g)].map((m) => ({
      key: m[1],
      bit: m[2] === undefined ? null : Number(m[2]),
    }));
    const mine = catalog[name].map((x) => x.key);
    if (maskLists.has(name)) {
      assert.deepEqual(mine, entries.map((m) => m.key), `${name}: same keys in the same (bit) order`);
      entries.forEach((m, i) => assert.equal(m.bit, i, `${name}.${m.key} bit`));
    } else {
      assert.deepEqual([...mine].sort(), entries.map((m) => m.key).sort(), `${name}: same values`);
    }
  }
});

// ---------- pricing mirror (sample orders from the design doc) ----------

const pizza = (over) => ({ ...blankPizza(), crustType: 'REGULAR', pizzaSauce: 'MARINARA', stuffedCrust: false, ...over });

test('pricing: design-doc acceptance totals', () => {
  assert.equal(pizzaCents(pizza({ size: 'PERSONAL', meats: { PEPPERONI: 'on' } })), 950);
  assert.equal(pizzaCents(pizza({ size: 'MEDIUM', meats: { PEPPERONI: 'extra' } })), 1500);
  assert.equal(
    pizzaCents(pizza({ size: 'LARGE', meats: { PEPPERONI: 'extra', BACON: 'on' }, cheeses: { MOZZARELLA: 'extra' } })),
    2715,
  );
  assert.equal(drinkCents('MEDIUM'), 250);
  assert.equal(KNOT_CENTS, 150);
  assert.equal(formatCents(2715), '$27.15');
  assert.equal(pizzaCents(blankPizza()), null, 'no size, no estimate');
});

test('pricing: other toppings, sauces, crusts and stuffed crust are free', () => {
  const base = pizzaCents(pizza({ size: 'MEDIUM' }));
  assert.equal(base, 1200);
  const loaded = pizza({
    size: 'MEDIUM',
    crustType: 'GLUTEN_FREE',
    pizzaSauce: 'PESTO',
    stuffedCrust: true,
    toppings: Object.fromEntries(TOPPING_KEYS.map((k) => [k, 'extra'])),
  });
  assert.equal(pizzaCents(loaded), 1200);
});

test('pricing: the backend counts extra bits without a base bit, and so does the mirror', () => {
  assert.equal(pizzaCentsFromMasks('MEDIUM', 1 << 16, 0), 1200 + 100);
});

test('signature pizzas cost what the design doc says and only use backend ingredients', () => {
  const [margherita, veggie] = SIGNATURE_PIZZAS;
  assert.equal(pizzaCents(pizzaFromSignature(margherita)), 1350);
  assert.equal(pizzaCents(pizzaFromSignature(veggie)), 925);
  for (const sig of SIGNATURE_PIZZAS) {
    assert.ok(catalog.has(catalog.SIZES, sig.size));
    assert.ok(catalog.has(catalog.CRUSTS, sig.crustType));
    assert.ok(catalog.has(catalog.SAUCES, sig.pizzaSauce));
    for (const k of Object.keys(sig.meats)) assert.ok(MEAT_KEYS.includes(k), k);
    for (const k of Object.keys(sig.cheeses)) assert.ok(CHEESE_KEYS.includes(k), k);
    for (const k of Object.keys(sig.toppings)) assert.ok(TOPPING_KEYS.includes(k), k);
    assert.equal(pizzaFromSignature(sig).stuffedCrust, null, 'stuffed crust is always asked');
  }
});

// ---------- descriptions ----------

test('summary line matches the design doc format', () => {
  const p = pizza({
    size: 'LARGE',
    stuffedCrust: true,
    meats: { PEPPERONI: 'extra', BACON: 'on' },
    cheeses: { MOZZARELLA: 'on' },
    toppings: { BASIL_LEAVES: 'on' },
  });
  assert.equal(
    pizzaSummaryLine(p),
    'Large · Regular crust · Stuffed — Marinara — Meats: Pepperoni (extra), Bacon — Cheese: Mozzarella — Other: Basil leaves',
  );
  assert.equal(pizzaHeadline(pizza({ size: 'MEDIUM', crustType: 'GLUTEN_FREE' })), 'Medium, Gluten-free crust');
});

test('unknown backend values show their raw name instead of breaking', () => {
  assert.equal(pizzaHeadline(pizza({ size: 'HUGE', crustType: 'DEEP_DISH' })), 'HUGE (unknown), DEEP_DISH (unknown) crust');
});

// ---------- dates and receipts ----------

test('order time: string and array forms, no time-zone shifting', () => {
  assert.equal(stampForFilename('2026-12-01T14:30:55.123456'), '20261201-143055');
  assert.equal(stampForFilename([2026, 12, 1, 14, 30, 55, 123456000]), '20261201-143055');
  assert.equal(stampForFilename('2026-12-01T23:59'), '20261201-235900');
  assert.equal(displayTime('2026-01-05T04:03:02'), '2026-01-05 04:03:02');
  assert.equal(displayTime(null), '—');
  assert.equal(receiptFilename('2026-12-01T14:30:55'), '20261201-143055.txt');
  assert.equal(receiptFilename(undefined), null);
  assert.ok(sortKey('2026-12-02T00:00:00') > sortKey('2026-12-01T23:59:59'));
});

test('receipt: the design doc example, with grouped knots', () => {
  const order = {
    id: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
    orderTime: '2026-12-01T14:30:55.5',
    priceCents: 1900,
    items: [
      { id: 'a', kind: 'pizza', ...pizzaFromSignature(SIGNATURE_PIZZAS[0]), stuffedCrust: false, priceCents: 1350 },
      { id: 'b', kind: 'drink', drinkChoice: 'COCA_COLA', drinkSize: 'MEDIUM', priceCents: 250 },
      { id: 'c', kind: 'knot', priceCents: 150 },
      { id: 'd', kind: 'knot', priceCents: 150 },
    ],
  };
  const text = formatReceipt(order);
  const lines = text.split('\n');
  assert.equal(lines[0], 'SALAMI SERGEANT GUISEPPE’S PIES');
  assert.match(lines[1], /^Order 3f2a9c1e\s+Updated 2026-12-01 14:30:55$/);
  assert.match(text, /Pizza — Medium, Regular crust\s+\$13\.50/);
  // toppings print in menu order (the order of the backend's enum), wrapped between toppings
  assert.match(text, /\n {2}Sauce: Marinara\n {2}Cheese: Mozzarella\n {2}Other: Basil leaves,\n {9}Heirloom tomato slices\n/);
  assert.match(text, /Drink — Medium Coca-Cola\s+\$2\.50/);
  assert.match(text, /2× Garlic knots\s+\$3\.00/);
  assert.match(text, /TOTAL\s+\$19\.00\n$/);
  assert.ok(lines.every((l) => l.length <= 44), 'no line wider than the receipt');
});

test('receipt: identical pizzas group, different ones do not', () => {
  const a = { kind: 'pizza', ...pizza({ size: 'LARGE', meats: { BACON: 'on' } }), priceCents: 1950 };
  const b = { ...a, meats: { BACON: 'extra' }, priceCents: 2100 };
  const text = formatReceipt({ id: 'x', orderTime: '2026-12-01T10:00:00', priceCents: 6000, items: [a, { ...a, id: 'y' }, b] });
  assert.match(text, /2× Pizza — Large, Regular crust\s+\$39\.00/);
  assert.match(text, /\n\s*Pizza — Large, Regular crust\s+\$21\.00/);
});

test('receipt: a title too long for one line keeps the price beside the item name', () => {
  const big = { id: 'z', kind: 'pizza', ...pizza({ size: 'LARGE', stuffedCrust: true }), priceCents: 1650 };
  const lines = formatReceipt({ id: 'x', orderTime: '2026-12-01T10:00:00', priceCents: 1650, items: [big] }).split('\n');
  const at = lines.findIndex((l) => l.startsWith('Pizza — Large'));
  assert.match(lines[at], /^Pizza — Large\s+\$16\.50$/);
  assert.equal(lines[at + 1], '  Regular crust, Stuffed crust');
  assert.ok(lines.every((l) => l.length <= 44));
});

// ---------- adapters ----------

test('adapters: request bodies', () => {
  const body = toRequestItem({
    kind: 'pizza',
    ...pizza({ size: 'LARGE', stuffedCrust: true, meats: { PEPPERONI: 'extra' }, cheeses: { MOZZARELLA: 'on' }, toppings: { BASIL_LEAVES: 'on' } }),
    priceCents: 999,
  });
  assert.deepEqual(body, {
    type: 'PIZZA',
    size: 'LARGE',
    crustType: 'REGULAR',
    pizzaSauce: 'MARINARA',
    stuffedCrust: true,
    meatsMask: 0x0001_0001,
    cheesesMask: 1,
    regularToppingsMask: 4,
  });
  assert.deepEqual(toRequestItem({ kind: 'drink', drinkChoice: 'SPRITE', drinkSize: 'SMALL' }), {
    type: 'DRINK',
    drinkChoice: 'SPRITE',
    drinkSize: 'SMALL',
  });
  assert.deepEqual(toRequestItem({ kind: 'knot' }), { type: 'GARLIC_KNOT' });
  assert.deepEqual(toRequestItem({ kind: 'knot', id: 'k1' }), { type: 'GARLIC_KNOT', id: 'k1' });
  assert.ok(!('price' in toRequestItem({ kind: 'knot', priceCents: 150 })));
  assert.deepEqual(toRequestOrder([{ kind: 'knot' }]), { items: [{ type: 'GARLIC_KNOT' }] });
  assert.throws(() => toRequestItem({ kind: 'sundae' }));
});

test('adapters: responses decode masks, prices and unknown types', () => {
  const item = fromResponseItem({
    id: 'p1',
    type: 'PIZZA',
    size: 'MEDIUM',
    crustType: 'GLUTEN_FREE',
    pizzaSauce: 'PESTO',
    stuffedCrust: false,
    meatsMask: 0x0001_0001,
    cheesesMask: 0x0000_0006,
    regularToppingsMask: 0,
    price: 13.5,
  });
  assert.equal(item.kind, 'pizza');
  assert.equal(item.priceCents, 1350);
  assert.deepEqual(item.meats, { PEPPERONI: 'extra' });
  assert.deepEqual(item.cheeses, { PROVOLONE: 'on', PARMESAN: 'on' });
  assert.equal(fromResponseItem({ id: 'd', type: 'DRINK', drinkChoice: 'ICED_TEA', drinkSize: 'LARGE', price: 3 }).priceCents, 300);
  const odd = fromResponseItem({ id: 'z', type: 'SUNDAE', price: 1 });
  assert.equal(odd.kind, 'unknown');
  assert.deepEqual(toRequestItem(odd), { id: 'z', type: 'SUNDAE', price: 1 });
  const order = fromResponseOrder({ id: 'o', price: 19, orderTime: '2026-12-01T14:30:55', items: [{ id: 'k', type: 'GARLIC_KNOT', price: 1.5 }] });
  assert.deepEqual(order, {
    id: 'o',
    priceCents: 1900,
    orderTime: '2026-12-01T14:30:55',
    items: [{ id: 'k', priceCents: 150, kind: 'knot' }],
  });
  assert.equal(toCents(27.15), 2715);
  assert.equal(toCents('x'), null);
});
