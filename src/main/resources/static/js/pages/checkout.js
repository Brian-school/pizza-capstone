import { h, heading } from '../ui/dom.js';
import { button, itemLine, price, downloadText } from '../ui/components.js';
import { formatReceipt, receiptFilename } from '../domain/receipt.js';
import { stampForFilename } from '../domain/dates.js';

export const checkoutRoute = {
  title: 'Checkout',
  needsOrder: true,
  render(ctx) {
    const s = ctx.store.getState();
    const { items, priceCents } = s.order;
    if (items.length === 0) {
      // Nothing to check out (for example after the last item was removed on another screen).
      queueMicrotask(() => ctx.go('order'));
      return { el: h('section', { class: 'panel' }) };
    }

    const confirm = () => {
      if (s.busy) return;
      const order = s.order;
      const now = new Date();
      const filename =
        receiptFilename(order.orderTime) ??
        `${stampForFilename([now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()])}.txt`;
      downloadText(filename, formatReceipt(order));
      ctx.store.finishOrder(`Receipt saved as ${filename}.`);
      ctx.go('home');
    };

    const cancel = async () => {
      if (s.busy) return;
      const ok = await ctx.confirm({
        title: 'Cancel this order?',
        message: `The ${items.length === 1 ? 'item' : `${items.length} items`} on this ticket will be deleted.`,
        confirmLabel: 'Cancel order',
        cancelLabel: 'Keep order',
        danger: true,
      });
      if (ok && (await ctx.store.cancelOrder())) ctx.go('home');
    };

    const el = h(
      'section',
      { class: 'checkout' },
      h(
        'article',
        { class: 'ticket' },
        h('header', { class: 'ticket-head' }, heading(1, 'Check your order'), h('p', { class: 'ticket-count' }, 'Make sure everything is right.')),
        h('ol', { class: 'lines', 'aria-label': 'Items in this order' }, items.map((item) => itemLine(item))),
        h('div', { class: 'total-row' }, h('span', {}, 'Total'), price(priceCents, 'total-amount')),
      ),
      h(
        'div',
        { class: 'actions', role: 'group', 'aria-label': 'Checkout actions' },
        button({ label: 'Confirm order', fk: 'confirm', disabled: s.busy, onClick: confirm, hint: 'Saves the receipt and returns home' }),
        button({ label: 'Back to order', variant: 'secondary', fk: 'back', disabled: s.busy, onClick: () => ctx.go('order') }),
        button({ label: 'Cancel order', variant: 'quiet', fk: 'cancel', disabled: s.busy, loading: s.busyOp === 'cancel', onClick: cancel }),
        h('p', { class: 'field-hint' }, 'Your browser saves the receipt to its Downloads folder.'),
      ),
    );
    return { el };
  },
};
