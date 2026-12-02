import { h, heading } from '../ui/dom.js';
import { button, itemLine, price } from '../ui/components.js';
import { resetBuilder } from './pizza.js';
import { resetDrink } from './drink.js';
import { resetKnots } from './knots.js';

export const orderRoute = {
  title: 'Your order',
  needsOrder: true,
  render(ctx) {
    const s = ctx.store.getState();
    const { items, priceCents } = s.order;
    const empty = items.length === 0;
    const busy = s.busy;

    const addPizza = () => {
      if (busy) return;
      resetBuilder();
      ctx.go('pizza');
    };
    const addDrink = () => {
      if (busy) return;
      resetDrink();
      ctx.go('drink');
    };
    const addKnots = () => {
      if (busy) return;
      resetKnots();
      ctx.go('knots');
    };
    const checkout = () => {
      if (!busy && !empty) ctx.go('checkout');
    };
    const cancel = async () => {
      if (busy) return;
      if (!empty) {
        const ok = await ctx.confirm({
          title: 'Cancel this order?',
          message: `The ${items.length === 1 ? 'item' : `${items.length} items`} on this ticket will be deleted.`,
          confirmLabel: 'Cancel order',
          cancelLabel: 'Keep order',
          danger: true,
        });
        if (!ok) return;
      }
      if (await ctx.store.cancelOrder()) ctx.go('home');
    };

    const ticket = h(
      'article',
      { class: 'ticket' },
      h('header', { class: 'ticket-head' }, heading(1, 'Your order'), h('p', { class: 'ticket-count' }, `${items.length} ${items.length === 1 ? 'item' : 'items'}`)),
      empty
        ? h('p', { class: 'ticket-empty' }, 'Nothing on the ticket yet. Add a pizza, a drink, or garlic knots.')
        : h(
            'ol',
            { class: 'lines', 'aria-label': 'Items in this order, newest last' },
            items.map((item) =>
              itemLine(item, {
                onRemove: () => ctx.store.removeItem(item.id),
                removeDisabled: busy,
                removing: s.busyOp === `remove:${item.id}`,
              }),
            ),
          ),
      h('div', { class: 'total-row', 'aria-live': 'polite' }, h('span', {}, 'Total'), price(priceCents, 'total-amount')),
    );

    const actions = h(
      'div',
      { class: 'actions', role: 'group', 'aria-label': 'Order actions' },
      button({ keycap: '1', label: 'Add pizza', variant: 'key', fk: 'add-pizza', disabled: busy, onClick: addPizza }),
      button({ keycap: '2', label: 'Add drink', variant: 'key', fk: 'add-drink', disabled: busy, onClick: addDrink }),
      button({ keycap: '3', label: 'Add garlic knots', variant: 'key', fk: 'add-knots', disabled: busy, onClick: addKnots }),
      button({ keycap: '4', label: 'Checkout', variant: 'primary', fk: 'checkout', disabled: busy || empty, onClick: checkout }),
      button({ keycap: '0', label: 'Cancel order', variant: 'quiet', fk: 'cancel', disabled: busy, loading: s.busyOp === 'cancel', onClick: cancel }),
    );

    return {
      el: h('section', { class: 'order-layout' }, ticket, actions),
      hotkeys: { 1: addPizza, 2: addDrink, 3: addKnots, 4: checkout, 0: cancel },
    };
  },
};
