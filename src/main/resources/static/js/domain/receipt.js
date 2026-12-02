// Receipt text and file name (design doc, section 9).
//   File name: yyyyMMdd-HHmmss.txt, from the order's last-updated time.
//   Identical items are grouped: "2× Garlic knots".

import { formatCents } from './pricingMirror.js';
import { displayTime, stampForFilename } from './dates.js';
import { itemTitle, itemHeadline, itemDetails, itemSignature } from './describe.js';

export const SHOP_NAME = 'SALAMI SERGEANT GUISEPPE’S PIES';
const WIDTH = 44;

export function receiptFilename(orderTime) {
  const stamp = stampForFilename(orderTime);
  return stamp ? `${stamp}.txt` : null;
}

const spread = (left, right, width) =>
  left + ' '.repeat(Math.max(1, width - left.length - right.length)) + right;

/** Wrap words so no line is longer than `width`. */
function wrapWords(text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** "  Other: Heirloom tomato slices,\n         Basil leaves" - breaks only between toppings. */
function detailLines(name, text, width) {
  const prefix = `  ${name}: `;
  const hang = ' '.repeat(prefix.length);
  const names = text.split(', ');
  const lines = [];
  let line = prefix;
  names.forEach((entry, i) => {
    const piece = entry + (i < names.length - 1 ? ',' : '');
    const first = line === prefix || line === hang;
    if (!first && line.length + 1 + piece.length > width) {
      lines.push(line);
      line = hang + piece;
    } else {
      line += (first ? '' : ' ') + piece;
    }
  });
  lines.push(line);
  return lines;
}

/**
 * A title on the left and a price on the right. When the whole title doesn't fit, the price stays on
 * the first line next to the item name and the rest of the title follows, indented.
 */
function priceLine(title, price, width) {
  if (title.length + 1 + price.length <= width) return [spread(title, price, width)];
  const cut = title.indexOf(', ');
  if (cut > 0 && cut + 1 + price.length <= width) {
    const rest = wrapWords(title.slice(cut + 2), width - 2).map((line) => `  ${line}`);
    return [spread(title.slice(0, cut), price, width), ...rest];
  }
  const parts = wrapWords(title, Math.max(width - price.length - 1, 10));
  const last = parts.pop();
  return [...parts, spread(last, price, width)];
}

function groupItems(items) {
  const groups = [];
  const bySignature = new Map();
  for (const item of items) {
    const key = itemSignature(item);
    let group = bySignature.get(key);
    if (!group) {
      group = { item, count: 0, cents: 0 };
      bySignature.set(key, group);
      groups.push(group);
    }
    group.count += 1;
    group.cents += item.priceCents ?? 0;
  }
  return groups;
}

/** @param {{id: string, items: object[], priceCents: number, orderTime: *}} order */
export function formatReceipt(order, width = WIDTH) {
  const rule = '-'.repeat(width);
  const out = [SHOP_NAME, spread(`Order ${String(order.id ?? '').slice(0, 8)}`, `Updated ${displayTime(order.orderTime)}`, width), rule];

  for (const { item, count, cents } of groupItems(order.items)) {
    const headline = itemHeadline(item);
    const qty = count > 1 ? `${count}× ` : '';
    const title = headline ? `${qty}${itemTitle(item)} — ${headline}` : `${qty}${itemTitle(item)}`;
    out.push(...priceLine(title, formatCents(cents), width));
    for (const [name, text] of itemDetails(item)) out.push(...detailLines(name, text, width));
  }

  out.push(rule, spread('TOTAL', formatCents(order.priceCents), width), '');
  return out.join('\n');
}
