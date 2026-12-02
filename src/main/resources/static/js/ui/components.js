import { h } from './dom.js';
import { formatCents } from '../domain/pricingMirror.js';
import { itemTitle, itemHeadline, itemDetails, pizzaSummaryLine } from '../domain/describe.js';

/** A button. `keycap` shows the menu number (the matching keyboard shortcut is wired by the page). */
export function button({ label, onClick, variant = 'primary', disabled = false, loading = false, fk, keycap, hint, ariaLabel, type = 'button' }) {
  return h(
    'button',
    {
      type,
      class: `btn btn-${variant}${loading ? ' is-loading' : ''}${keycap !== undefined ? ' has-keycap' : ''}`,
      disabled: disabled || loading,
      'aria-busy': loading ? 'true' : null,
      'aria-label': ariaLabel,
      fk,
      onClick,
    },
    keycap !== undefined && h('span', { class: 'keycap', 'aria-hidden': 'true' }, keycap),
    h('span', { class: 'btn-text' }, h('span', { class: 'btn-label' }, label), hint && h('span', { class: 'btn-hint' }, hint)),
  );
}

/** A labelled native dropdown. options: [{ key, label }]. Nothing is preselected unless `value` is set. */
export function selectField({ id, label, options, value = '', placeholder, onChange, fk, hint }) {
  const select = h(
    'select',
    { id, fk, value, onChange: (e) => onChange(e.target.value) },
    h('option', { value: '' }, placeholder ?? 'Choose…'),
    options.map((o) => h('option', { value: o.key }, o.label)),
  );
  return h('div', { class: 'field' }, h('label', { for: id }, label), select, hint && h('p', { class: 'field-hint' }, hint));
}

/** − 3 + quantity control. */
export function stepper({ label, value, min = 1, max = 10, onChange, fkBase }) {
  return h(
    'div',
    { class: 'stepper', role: 'group', 'aria-label': label },
    h('button', { type: 'button', class: 'step-btn', 'aria-label': `One fewer`, fk: `${fkBase}-minus`, disabled: value <= min, onClick: () => onChange(value - 1) }, '−'),
    h('output', { class: 'step-value', 'aria-live': 'polite' }, String(value)),
    h('button', { type: 'button', class: 'step-btn', 'aria-label': `One more`, fk: `${fkBase}-plus`, disabled: value >= max, onClick: () => onChange(value + 1) }, '+'),
  );
}

export const price = (cents, cls = '') => h('span', { class: `price ${cls}`.trim() }, formatCents(cents));

/** One ticket line: title, a dotted leader and the price, then the details under it. */
export function itemLine(item, { onRemove, removeDisabled, removing } = {}) {
  const headline = itemHeadline(item);
  const label = item.kind === 'pizza' ? pizzaSummaryLine(item) : [itemTitle(item), headline].filter(Boolean).join(' ');
  return h(
    'li',
    { class: `line line-${item.kind}`, 'aria-label': label },
    h(
      'div',
      { class: 'line-top' },
      h('span', { class: 'line-title' }, itemTitle(item)),
      h('span', { class: 'leader', 'aria-hidden': 'true' }),
      price(item.priceCents),
    ),
    headline && h('p', { class: 'line-headline' }, headline),
    itemDetails(item).length > 0 &&
      h(
        'dl',
        { class: 'line-details' },
        itemDetails(item).map(([name, text]) => [h('dt', {}, name), h('dd', {}, text)]),
      ),
    onRemove &&
      h(
        'button',
        {
          type: 'button',
          class: `link-btn${removing ? ' is-loading' : ''}`,
          'aria-label': `Remove ${itemTitle(item)}${headline ? `, ${headline}` : ''}`,
          disabled: removeDisabled,
          fk: `remove-${item.id}`,
          onClick: onRemove,
        },
        'Remove',
      ),
  );
}

/** Modal yes/no. Resolves true when the person confirms. Uses <dialog>, so Escape cancels. */
export function confirmDialog({ title, message, confirmLabel = 'Yes', cancelLabel = 'Keep it', danger = false }) {
  return new Promise((resolve) => {
    const dialog = h(
      'dialog',
      { class: 'confirm', 'aria-labelledby': 'confirm-title' },
      h('h2', { id: 'confirm-title' }, title),
      h('p', {}, message),
      h(
        'div',
        { class: 'confirm-actions' },
        h('button', { type: 'button', class: 'btn btn-secondary', onClick: () => dialog.close('cancel') }, cancelLabel),
        h('button', { type: 'button', class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, onClick: () => dialog.close('ok') }, confirmLabel),
      ),
    );
    dialog.addEventListener('close', () => {
      const ok = dialog.returnValue === 'ok';
      dialog.remove();
      resolve(ok);
    });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('.btn-secondary')?.focus();
  });
}

/** Save text as a file through the browser's download. */
export function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = h('a', { href: url, download: filename, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
