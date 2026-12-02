// Translates between the frontend's item shapes and the backend's JSON.
//
// Frontend items:
//   { id?, kind: 'pizza', size, crustType, pizzaSauce, stuffedCrust, meats, cheeses, toppings, priceCents? }
//   { id?, kind: 'drink', drinkChoice, drinkSize, priceCents? }
//   { id?, kind: 'knot', priceCents? }
//   meats / cheeses / toppings are { KEY: 'on' | 'extra' }.
//
// The backend tells item kinds apart with a "type" property declared on MenuItem
// (@JsonTypeInfo / @JsonSubTypes). If those names ever change, this is the only file to edit.

import { MEAT_KEYS, CHEESE_KEYS, TOPPING_KEYS } from '../domain/catalog.js';
import { encode, decode } from '../domain/masks.js';

export const TYPE = { pizza: 'PIZZA', drink: 'DRINK', knot: 'GARLIC_KNOT' };

/** price (a JSON number such as 13.5) -> integer cents, or null. */
export function toCents(price) {
  const n = Number(price);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** Request body for one item. "price" is never sent: the server computes it. */
export function toRequestItem(item) {
  let body;
  switch (item.kind) {
    case 'pizza':
      body = {
        type: TYPE.pizza,
        size: item.size,
        crustType: item.crustType,
        pizzaSauce: item.pizzaSauce,
        stuffedCrust: Boolean(item.stuffedCrust),
        meatsMask: encode(MEAT_KEYS, item.meats),
        cheesesMask: encode(CHEESE_KEYS, item.cheeses),
        regularToppingsMask: encode(TOPPING_KEYS, item.toppings),
      };
      break;
    case 'drink':
      body = { type: TYPE.drink, drinkChoice: item.drinkChoice, drinkSize: item.drinkSize };
      break;
    case 'knot':
      body = { type: TYPE.knot };
      break;
    case 'unknown':
      return item.raw; // an item kind this frontend doesn't know: send it back untouched
    default:
      throw new Error(`Cannot send an item of kind "${item.kind}".`);
  }
  if (item.id) body.id = item.id;
  return body;
}

export function toRequestOrder(items) {
  return { items: items.map(toRequestItem) };
}

export function fromResponseItem(json) {
  const common = { id: json.id, priceCents: toCents(json.price) };
  switch (json.type) {
    case TYPE.pizza:
      return {
        ...common,
        kind: 'pizza',
        size: json.size,
        crustType: json.crustType,
        pizzaSauce: json.pizzaSauce,
        stuffedCrust: Boolean(json.stuffedCrust),
        meats: decode(MEAT_KEYS, json.meatsMask),
        cheeses: decode(CHEESE_KEYS, json.cheesesMask),
        toppings: decode(TOPPING_KEYS, json.regularToppingsMask),
      };
    case TYPE.drink:
      return { ...common, kind: 'drink', drinkChoice: json.drinkChoice, drinkSize: json.drinkSize };
    case TYPE.knot:
      return { ...common, kind: 'knot' };
    default:
      return { ...common, kind: 'unknown', raw: json };
  }
}

export function fromResponseOrder(json) {
  return {
    id: json.id,
    items: (json.items ?? []).map(fromResponseItem),
    priceCents: toCents(json.price) ?? 0,
    orderTime: json.orderTime ?? null,
  };
}
