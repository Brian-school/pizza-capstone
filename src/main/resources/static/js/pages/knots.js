import { h, heading } from '../ui/dom.js';
import { button, stepper, price } from '../ui/components.js';
import { KNOT_CENTS, formatCents } from '../domain/pricingMirror.js';

const draft = { qty: 1 };
export function resetKnots() {
  draft.qty = 1;
}

export const knotsRoute = {
  title: 'Add garlic knots',
  needsOrder: true,
  render(ctx) {
    const s = ctx.store.getState();

    const add = async () => {
      if (s.busy) return;
      const items = Array.from({ length: draft.qty }, () => ({ kind: 'knot' }));
      if (await ctx.store.addItems(items)) {
        resetKnots();
        ctx.go('order');
      }
    };

    const el = h(
      'section',
      { class: 'panel form-panel' },
      heading(1, 'Add garlic knots'),
      h('p', { class: 'lede' }, `${formatCents(KNOT_CENTS)} per order of knots.`),
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'field-label' }, 'How many orders'),
        stepper({ label: 'How many orders of garlic knots', value: draft.qty, fkBase: 'knots-qty', onChange: (n) => {
          draft.qty = n;
          ctx.rerender();
        } }),
      ),
      h(
        'div',
        { class: 'form-bar' },
        h('p', { class: 'estimate', 'aria-live': 'polite' }, h('span', { class: 'estimate-label' }, 'Adds'), price(KNOT_CENTS * draft.qty)),
        h(
          'div',
          { class: 'bar-actions' },
          button({ label: 'Back to order', variant: 'secondary', fk: 'back', disabled: s.busy, onClick: () => ctx.go('order') }),
          button({ label: 'Add to order', fk: 'add', disabled: s.busy, loading: s.busyOp === 'add', onClick: add }),
        ),
      ),
    );
    return { el };
  },
};
