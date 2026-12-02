import { h, heading } from '../ui/dom.js';
import { button, selectField, stepper, price } from '../ui/components.js';
import { DRINK_SIZES, DRINK_CHOICES, has } from '../domain/catalog.js';
import { DRINK_CENTS, formatCents } from '../domain/pricingMirror.js';

const draft = { size: '', choice: '', qty: 1 };
export function resetDrink() {
  Object.assign(draft, { size: '', choice: '', qty: 1 });
}

export const drinkRoute = {
  title: 'Add a drink',
  needsOrder: true,
  render(ctx) {
    const s = ctx.store.getState();
    const ready = has(DRINK_SIZES, draft.size) && has(DRINK_CHOICES, draft.choice);
    const each = DRINK_CENTS[draft.size];

    const add = async () => {
      if (!ready || s.busy) return;
      const items = Array.from({ length: draft.qty }, () => ({ kind: 'drink', drinkChoice: draft.choice, drinkSize: draft.size }));
      if (await ctx.store.addItems(items)) {
        resetDrink();
        ctx.go('order');
      }
    };

    const el = h(
      'section',
      { class: 'panel form-panel' },
      heading(1, 'Add a drink'),
      h('p', { class: 'lede' }, 'Pick a size and a flavor. Every flavor costs the same.'),
      selectField({
        id: 'drink-size',
        label: 'Drink size',
        options: DRINK_SIZES.map((d) => ({ key: d.key, label: `${d.label}, ${formatCents(DRINK_CENTS[d.key])}` })),
        value: draft.size,
        placeholder: 'Choose a size',
        fk: 'drink-size',
        onChange: (v) => {
          draft.size = v;
          ctx.rerender();
        },
      }),
      selectField({
        id: 'drink-choice',
        label: 'Flavor',
        options: DRINK_CHOICES,
        value: draft.choice,
        placeholder: 'Choose a flavor',
        fk: 'drink-choice',
        onChange: (v) => {
          draft.choice = v;
          ctx.rerender();
        },
      }),
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'field-label', id: 'drink-qty-label' }, 'How many'),
        stepper({ label: 'How many drinks', value: draft.qty, fkBase: 'drink-qty', onChange: (n) => {
          draft.qty = n;
          ctx.rerender();
        } }),
      ),
      h(
        'div',
        { class: 'form-bar' },
        h('p', { class: 'estimate', 'aria-live': 'polite' }, h('span', { class: 'estimate-label' }, 'Adds'), price(each == null ? null : each * draft.qty)),
        h(
          'div',
          { class: 'bar-actions' },
          button({ label: 'Back to order', variant: 'secondary', fk: 'back', disabled: s.busy, onClick: () => ctx.go('order') }),
          button({ label: 'Add to order', fk: 'add', disabled: !ready || s.busy, loading: s.busyOp === 'add', onClick: add }),
        ),
      ),
    );
    return { el };
  },
};
