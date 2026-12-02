// A copy of the backend's price rules, used ONLY for "+$x" hints and the estimate shown while a
// pizza is being built. Every total shown after an item is saved comes from the backend.
//
// Mirrors Pizza.getPrice(), Drink.getPrice() and GarlicKnot.getPrice(). All values are integer cents.
// Keep this file in step with the backend (tests/pricing.test.mjs checks the sample orders).

import { MEAT_KEYS, CHEESE_KEYS } from './catalog.js';
import { EXTRA_SHIFT, encode } from './masks.js';

export const PIZZA_CENTS = {
  PERSONAL: { base: 850, meat: 100, extraMeat: 50, cheese: 75, extraCheese: 30 },
  MEDIUM: { base: 1200, meat: 200, extraMeat: 100, cheese: 150, extraCheese: 60 },
  LARGE: { base: 1650, meat: 300, extraMeat: 150, cheese: 225, extraCheese: 90 },
};

export const DRINK_CENTS = { SMALL: 200, MEDIUM: 250, LARGE: 300 };
export const KNOT_CENTS = 150;

// The backend counts active bits and extra bits independently, so this does too.
function countBits(order, mask, shift) {
  let n = 0;
  order.forEach((_, i) => {
    if (mask & (1 << (i + shift))) n += 1;
  });
  return n;
}

/** Price of a pizza from its size and raw masks. Returns null when the size is unknown. */
export function pizzaCentsFromMasks(size, meatsMask, cheesesMask) {
  const t = PIZZA_CENTS[size];
  if (!t) return null;
  const meats = countBits(MEAT_KEYS, meatsMask, 0);
  const extraMeats = countBits(MEAT_KEYS, meatsMask, EXTRA_SHIFT);
  const cheeses = countBits(CHEESE_KEYS, cheesesMask, 0);
  const extraCheeses = countBits(CHEESE_KEYS, cheesesMask, EXTRA_SHIFT);
  return (
    t.base + t.meat * meats + t.extraMeat * extraMeats + t.cheese * cheeses + t.extraCheese * extraCheeses
  );
}

/** Estimate for a pizza being built. Null until a size is chosen. */
export function pizzaCents(pizza) {
  return pizzaCentsFromMasks(pizza.size, encode(MEAT_KEYS, pizza.meats), encode(CHEESE_KEYS, pizza.cheeses));
}

export function drinkCents(drinkSize) {
  return DRINK_CENTS[drinkSize] ?? null;
}

export function formatCents(cents) {
  if (cents == null || Number.isNaN(cents)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}
