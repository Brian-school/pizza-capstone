// Plain-language descriptions of order items, shared by the screens and the receipt.

import {
  SIZES,
  CRUSTS,
  SAUCES,
  MEATS,
  CHEESES,
  TOPPINGS,
  DRINK_SIZES,
  DRINK_CHOICES,
  labelOf,
} from './catalog.js';

const picked = (list, selection = {}) =>
  list
    .filter((entry) => selection[entry.key])
    .map((entry) => (selection[entry.key] === 'extra' ? `${entry.label} (extra)` : entry.label));

export function sizeName(key) {
  const size = SIZES.find((s) => s.key === key);
  return size ? size.short : `${key} (unknown)`;
}

/** "Medium, Regular crust" / "Large, Gluten-free crust, Stuffed crust" */
export function pizzaHeadline(p) {
  const crust = `${labelOf(CRUSTS, p.crustType)} crust`;
  return `${sizeName(p.size)}, ${crust}${p.stuffedCrust ? ', Stuffed crust' : ''}`;
}

/** [['Sauce', 'Marinara'], ['Meats', 'Pepperoni (extra), Bacon'], ...] - empty groups are left out. */
export function pizzaDetails(p) {
  const rows = [['Sauce', labelOf(SAUCES, p.pizzaSauce)]];
  const meats = picked(MEATS, p.meats);
  const cheeses = picked(CHEESES, p.cheeses);
  const others = picked(TOPPINGS, p.toppings);
  if (meats.length) rows.push(['Meats', meats.join(', ')]);
  if (cheeses.length) rows.push(['Cheese', cheeses.join(', ')]);
  if (others.length) rows.push(['Other', others.join(', ')]);
  return rows;
}

/** The one-line summary from the design doc, section 5.3 (used for accessible names and tests). */
export function pizzaSummaryLine(p) {
  const crust = `${labelOf(CRUSTS, p.crustType)} crust`;
  const head = `${sizeName(p.size)} · ${crust}${p.stuffedCrust ? ' · Stuffed' : ''}`;
  const [sauce, ...groups] = pizzaDetails(p);
  return [head, sauce[1], ...groups.map(([name, text]) => `${name}: ${text}`)].join(' — ');
}

export function drinkHeadline(d) {
  return `${labelOf(DRINK_SIZES, d.drinkSize)} ${labelOf(DRINK_CHOICES, d.drinkChoice)}`;
}

export function itemTitle(item) {
  switch (item.kind) {
    case 'pizza':
      return 'Pizza';
    case 'drink':
      return 'Drink';
    case 'knot':
      return 'Garlic knots';
    default:
      return 'Unknown item';
  }
}

/** A short second line for an item, or '' when the title says it all. */
export function itemHeadline(item) {
  if (item.kind === 'pizza') return pizzaHeadline(item);
  if (item.kind === 'drink') return drinkHeadline(item);
  return '';
}

/** Detail rows for an item (only pizzas have any). */
export function itemDetails(item) {
  return item.kind === 'pizza' ? pizzaDetails(item) : [];
}

// JSON with keys sorted at every level, so equal products give equal text.
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    const body = Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable(value[k])}`);
    return `{${body.join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Items that are the same product (ignoring id and price), so the receipt can print "2× Garlic knots". */
export function itemSignature(item) {
  const { id, priceCents, ...rest } = item; // eslint-disable-line no-unused-vars
  return stable(rest);
}
