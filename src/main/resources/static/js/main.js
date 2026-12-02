// Entry point: wires the order service client, the order store and the screens together.
// Screens are plain functions that return DOM; this file re-renders the current one whenever the
// store changes, keeps keyboard focus where it was, and handles the number-key shortcuts.

import { createOrdersClient } from './api/ordersClient.js';
import { createStore, safeSessionStorage } from './state/store.js';
import { confirmDialog } from './ui/components.js';
import { h } from './ui/dom.js';
import { homeRoute } from './pages/home.js';
import { orderRoute } from './pages/order.js';
import { pizzaRoute } from './pages/pizza.js';
import { drinkRoute } from './pages/drink.js';
import { knotsRoute } from './pages/knots.js';
import { checkoutRoute } from './pages/checkout.js';
import { historyRoute } from './pages/history.js';
import { goodbyeRoute } from './pages/goodbye.js';

const SHOP = 'Salami Sergeant Guiseppe’s Pies';
const routes = {
  home: homeRoute,
  order: orderRoute,
  pizza: pizzaRoute,
  drink: drinkRoute,
  knots: knotsRoute,
  checkout: checkoutRoute,
  history: historyRoute,
  goodbye: goodbyeRoute,
};

const api = createOrdersClient({ baseUrl: globalThis.SSGP_CONFIG?.apiBase ?? '' });
const store = createStore({ api, storage: safeSessionStorage() });

const view = document.getElementById('view');
const alerts = document.getElementById('alerts');
const statusEl = document.getElementById('status');

let hotkeys = {};
// A control that had focus but was disabled in the last render (a save was running). Its replacement
// can't take focus yet, so we remember it and try again on the next render.
let carryFocus = null;

const routeName = () => {
  const name = location.hash.replace(/^#\/?/, '').split('?')[0];
  return routes[name] ? name : 'home';
};

function go(name) {
  const target = name === 'home' ? '#/' : `#/${name}`;
  if (routeName() === name) {
    // Same screen: the hash won't change, so show it again ourselves.
    if (location.hash !== target && !(name === 'home' && (location.hash === '' || location.hash === '#'))) location.hash = target;
    render({ enter: true, focusHeading: true });
  } else {
    location.hash = target; // the hashchange listener renders
  }
}

function render({ enter = false, focusHeading = false, focus } = {}) {
  const name = routeName();
  const route = routes[name];

  if (route.needsOrder && !store.getState().active) {
    // A reload or a stale link: there is no order to show, so go home.
    history.replaceState(null, '', '#/');
    return render({ enter: true, focusHeading: true });
  }
  if (enter) route.enter?.(ctx);

  // Which control has focus now? Its replacement (same data-fk) gets focus after the screen is redrawn.
  const active = view.contains(document.activeElement) ? document.activeElement : null;
  const key = focus ?? active?.dataset?.fk ?? (active ? null : carryFocus);
  const hadFocus = Boolean(active) || carryFocus !== null;

  const { el, hotkeys: keys } = route.render(ctx);
  hotkeys = keys ?? {};
  view.replaceChildren(el);
  document.title = `${route.title} — ${SHOP}`;

  const focusHeadingNow = () => {
    (view.querySelector('[data-heading]') ?? view).focus({ preventScroll: true });
  };
  carryFocus = null;
  if (focusHeading) {
    focusHeadingNow();
    window.scrollTo(0, 0);
    return;
  }
  if (key) {
    const target = view.querySelector(`[data-fk="${CSS.escape(key)}"]`);
    if (target && !target.disabled) {
      target.focus({ preventScroll: true });
      return;
    }
    if (target) {
      carryFocus = key; // disabled while a save runs: try again on the next render
      return;
    }
  }
  if (hadFocus) focusHeadingNow(); // the control that had focus is gone (for example after Remove)
}

// The add screens move on to the order once their save works. A retried save has to do the same,
// otherwise the person is left on a form whose item was already added.
const ADD_SCREENS = new Set(['pizza', 'drink', 'knots']);
async function retry(error) {
  if ((await error.retry()) && ADD_SCREENS.has(routeName())) go('order');
}

let shownError = null;
function renderChrome() {
  const s = store.getState();
  statusEl.textContent = s.busy ? 'Saving…' : '';
  document.body.dataset.busy = s.busy ? 'true' : 'false';
  if (s.error === shownError) return;
  shownError = s.error;
  alerts.replaceChildren(
    ...(s.error
      ? [
          h(
            'div',
            { class: 'alert', role: 'alert' },
            h('p', {}, s.error.message),
            h(
              'div',
              { class: 'alert-actions' },
              s.error.retry && h('button', { type: 'button', class: 'alert-btn', onClick: () => retry(s.error) }, 'Retry'),
              h('button', { type: 'button', class: 'alert-btn alert-btn-quiet', onClick: () => store.dismissError() }, 'Dismiss'),
            ),
          ),
        ]
      : []),
  );
}

const ctx = { store, api, go, rerender: (opts) => render(opts), confirm: confirmDialog };

// The brief's menu numbers double as shortcuts (1-4 and 0), unless the person is typing or choosing.
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.('input, select, textarea, [contenteditable="true"]')) return;
  if (document.querySelector('dialog[open]')) return;
  const action = hotkeys[e.key];
  if (action && !store.getState().busy) {
    e.preventDefault();
    action();
  }
});

window.addEventListener('hashchange', () => render({ enter: true, focusHeading: true }));
store.subscribe(() => {
  renderChrome();
  render();
});

renderChrome();
render({ enter: true });
store.checkResume();
