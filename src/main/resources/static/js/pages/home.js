import { h, heading } from '../ui/dom.js';
import { button } from '../ui/components.js';
import { formatCents } from '../domain/pricingMirror.js';
import { displayTime } from '../domain/dates.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const homeRoute = {
  title: 'Home',
  render(ctx) {
    const s = ctx.store.getState();
    const blocked = s.busy || s.active || Boolean(s.resume);

    const start = () => {
      if (!blocked && ctx.store.startOrder()) ctx.go('order');
    };
    const exit = () => {
      if (!s.busy) ctx.go('goodbye');
    };

    const notice =
      s.notice &&
      h(
        'div',
        { class: 'notice', role: 'status' },
        h('span', { class: 'stamp', 'aria-hidden': 'true' }, 'Order up'),
        h('p', {}, s.notice),
        h('button', { type: 'button', class: 'link-btn', onClick: () => ctx.store.dismissNotice() }, 'Dismiss'),
      );

    const resume =
      s.resume &&
      h(
        'div',
        { class: 'banner', role: 'group', 'aria-label': 'Unfinished order' },
        h(
          'p',
          {},
          h('strong', {}, 'Unfinished order found. '),
          `${plural(s.resume.items.length, 'item', 'items')}, ${formatCents(s.resume.priceCents)}, last updated ${displayTime(s.resume.orderTime)}.`,
        ),
        h(
          'div',
          { class: 'banner-actions' },
          button({ label: 'Resume order', fk: 'resume', disabled: s.busy, onClick: () => ctx.store.resumeDraft() && ctx.go('order') }),
          button({
            label: 'Discard order',
            variant: 'secondary',
            fk: 'discard',
            disabled: s.busy,
            loading: s.busyOp === 'discard',
            onClick: () => ctx.store.discardDraft(),
          }),
        ),
      );

    const inProgress =
      s.active &&
      h(
        'div',
        { class: 'banner', role: 'group', 'aria-label': 'Order in progress' },
        h('p', {}, h('strong', {}, 'An order is in progress. '), 'Finish or cancel it before starting another.'),
        h('div', { class: 'banner-actions' }, button({ label: 'Return to order', fk: 'return', onClick: () => ctx.go('order') })),
      );

    const el = h(
      'section',
      { class: 'home' },
      notice,
      resume,
      inProgress,
      heading(1, 'Reporting for duty.', 'hero'),
      h('p', { class: 'lede' }, 'Pick a number to begin. Every pie is built to order.'),
      h(
        'div',
        { class: 'keys' },
        button({ keycap: '1', label: 'New order', hint: 'Start a fresh ticket', variant: 'key', fk: 'new-order', disabled: blocked, onClick: start }),
        button({ keycap: '0', label: 'Exit', hint: 'Close the kitchen', variant: 'key', fk: 'exit', disabled: s.busy, onClick: exit }),
      ),
      s.resume && h('p', { class: 'field-hint' }, 'Resume or discard the unfinished order to start a new one.'),
    );

    return { el, hotkeys: { 1: start, 0: exit } };
  },
};
