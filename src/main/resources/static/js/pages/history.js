// Past orders: read-only. Never offers to delete one.
// The order service has no "finished" flag, so unfinished orders from earlier sessions are listed too.

import { h, heading } from '../ui/dom.js';
import { button, itemLine, price, downloadText } from '../ui/components.js';
import { formatCents } from '../domain/pricingMirror.js';
import { displayTime, sortKey } from '../domain/dates.js';
import { formatReceipt, receiptFilename } from '../domain/receipt.js';

const hist = { status: 'idle', orders: [], error: '', selected: null };

function load(ctx) {
  hist.status = 'loading';
  hist.selected = null;
  ctx.api
    .listOrders()
    .then((orders) => {
      hist.orders = orders;
      hist.status = 'ready';
    })
    .catch((err) => {
      hist.error = err?.message || 'Something went wrong. Please try again.';
      hist.status = 'error';
    })
    .finally(() => {
      if (location.hash === '#/history') ctx.rerender();
    });
}

export const historyRoute = {
  title: 'Past orders',
  enter: load,
  render(ctx) {
    const s = ctx.store.getState();
    const skip = new Set([s.order.id, s.resume?.id].filter(Boolean)); // the order being built is not "past"
    const orders = hist.orders.filter((o) => !skip.has(o.id)).sort((a, b) => sortKey(b.orderTime) - sortKey(a.orderTime));
    const selected = orders.find((o) => o.id === hist.selected);

    let list;
    if (hist.status === 'loading' || hist.status === 'idle') list = h('p', { class: 'ticket-empty', role: 'status' }, 'Loading past orders…');
    else if (hist.status === 'error')
      list = h('div', { class: 'ticket-empty' }, h('p', {}, hist.error), button({ label: 'Try again', variant: 'secondary', fk: 'retry', onClick: () => load(ctx) }));
    else if (orders.length === 0) list = h('p', { class: 'ticket-empty' }, 'No past orders yet. Orders you confirm show up here.');
    else
      list = h(
        'ul',
        { class: 'history-list' },
        orders.map((o) =>
          h(
            'li',
            {},
            h(
              'button',
              {
                type: 'button',
                class: `history-row${o.id === hist.selected ? ' is-selected' : ''}`,
                fk: `order-${o.id}`,
                'aria-pressed': o.id === hist.selected ? 'true' : 'false',
                onClick: () => {
                  hist.selected = o.id;
                  ctx.rerender();
                },
              },
              h('span', { class: 'history-time' }, displayTime(o.orderTime)),
              h('span', { class: 'history-count' }, `${o.items.length} ${o.items.length === 1 ? 'item' : 'items'}`),
              h('span', { class: 'price' }, formatCents(o.priceCents)),
            ),
          ),
        ),
      );

    const detail =
      selected &&
      h(
        'article',
        { class: 'ticket', 'aria-label': 'Order details' },
        h('header', { class: 'ticket-head' }, h('h2', { class: 'heading' }, `Updated ${displayTime(selected.orderTime)}`), h('p', { class: 'ticket-count' }, `Order ${selected.id.slice(0, 8)}`)),
        h('ol', { class: 'lines' }, selected.items.map((item) => itemLine(item))),
        h('div', { class: 'total-row' }, h('span', {}, 'Total'), price(selected.priceCents, 'total-amount')),
        button({
          label: 'Download receipt',
          variant: 'secondary',
          fk: 'download',
          onClick: () => downloadText(receiptFilename(selected.orderTime) ?? `order-${selected.id.slice(0, 8)}.txt`, formatReceipt(selected)),
        }),
      );

    const el = h(
      'section',
      { class: 'history' },
      h('div', { class: 'panel' }, heading(1, 'Past orders'), h('p', { class: 'lede' }, 'Newest first. Times are when each order was last updated.'), list, h('p', { class: 'field-hint' }, 'Unfinished orders from earlier sessions may also appear here.')),
      detail,
      h('div', { class: 'form-bar' }, h('span'), button({ label: 'Back to home', variant: 'secondary', fk: 'home', onClick: () => ctx.go('home') })),
    );
    return { el };
  },
};
