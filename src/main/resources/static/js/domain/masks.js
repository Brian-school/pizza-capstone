// Topping bitmasks. For the topping at 0-based position n in its catalog list:
//   active bit = 1 << n          extra bit = 1 << (n + 16)
// "Extra" sets BOTH bits, because the backend counts extras independently of the base topping.
// The highest bit used is 28, so JavaScript's 32-bit bitwise operators are safe.

export const EXTRA_SHIFT = 16;

/** @param {string[]} order catalog keys, in bit order
 *  @param {Record<string, 'on'|'extra'>} selection */
export function encode(order, selection = {}) {
  let mask = 0;
  order.forEach((key, n) => {
    const pick = selection[key];
    if (pick === 'extra') mask |= (1 << n) | (1 << (n + EXTRA_SHIFT));
    else if (pick === 'on') mask |= 1 << n;
  });
  return mask;
}

/** @returns {Record<string, 'on'|'extra'>} keys beyond the catalog are ignored */
export function decode(order, mask) {
  const m = Number(mask) | 0;
  const out = {};
  order.forEach((key, n) => {
    if (m & (1 << (n + EXTRA_SHIFT))) out[key] = 'extra';
    else if (m & (1 << n)) out[key] = 'on';
  });
  return out;
}
