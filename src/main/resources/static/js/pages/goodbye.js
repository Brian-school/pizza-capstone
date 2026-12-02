import { h, heading } from '../ui/dom.js';
import { button } from '../ui/components.js';

// A browser tab can't close itself, so "Exit" lands here.
export const goodbyeRoute = {
  title: 'Kitchen closed',
  render(ctx) {
    const reopen = () => ctx.go('home');
    return {
      el: h(
        'section',
        { class: 'home' },
        heading(1, 'Kitchen closed.', 'hero'),
        h('p', { class: 'lede' }, 'Orders you confirmed are saved. You can close this tab or reopen the kitchen.'),
        h('div', { class: 'keys' }, button({ keycap: '1', label: 'Reopen the kitchen', variant: 'key', fk: 'reopen', onClick: reopen })),
      ),
      hotkeys: { 1: reopen },
    };
  },
};
