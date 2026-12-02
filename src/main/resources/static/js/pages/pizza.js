// The pizza builder. Steps follow the brief: crust, size, toppings (meat, cheese, other, sauce),
// stuffed crust, then a review. Nothing is preselected: every required answer is the customer's.
// Dropdowns only offer values the backend knows, so an invalid value can never be sent.

import { h, heading } from '../ui/dom.js';
import { button, selectField, price } from '../ui/components.js';
import { CRUSTS, SIZES, SAUCES, MEATS, CHEESES, TOPPINGS, has } from '../domain/catalog.js';
import { PIZZA_CENTS, pizzaCents, formatCents } from '../domain/pricingMirror.js';
import { SIGNATURE_PIZZAS, blankPizza, pizzaFromSignature } from '../domain/signaturePizzas.js';
import { pizzaHeadline, pizzaDetails } from '../domain/describe.js';
import { EGG_PAGE, eggUnlocked } from '../domain/easterEgg.js';

const STEPS = ['Crust', 'Size', 'Toppings', 'Stuffed crust', 'Review'];

// signatureId: which signature pizza the customer started from (null for "Build your own").
const builder = { step: 0, pizza: blankPizza(), signatureId: null };
export function resetBuilder() {
    builder.step = 0;
    builder.pizza = blankPizza();
    builder.signatureId = null;
}

// What each step needs before the customer can move on.
function stepValid(n, p) {
    switch (n) {
        case 1:
            return has(CRUSTS, p.crustType);
        case 2:
            return has(SIZES, p.size);
        case 3:
            return has(SAUCES, p.pizzaSauce); // toppings are optional, the sauce is not
        case 4:
            return typeof p.stuffedCrust === 'boolean';
        case 5:
            return [1, 2, 3, 4].every((k) => stepValid(k, p));
        default:
            return true;
    }
}
const canGoTo = (n, p) => [...Array(Math.max(0, n - 1)).keys()].every((i) => stepValid(i + 1, p));

export const pizzaRoute = {
    title: 'Add a pizza',
    needsOrder: true,
    render(ctx) {
        const s = ctx.store.getState();
        const b = builder;
        const p = b.pizza;
        const goStep = (n) => {
            b.step = n;
            ctx.rerender({ focusHeading: true });
        };

        if (b.step === 0) return { el: entryStep(ctx, goStep) };

        const addToOrder = async () => {
            if (!stepValid(5, p) || s.busy) return;
            if (await ctx.store.addItems([structuredClone(p)])) {
                resetBuilder();
                ctx.go('order');
            }
        };

        const bodies = { 1: crustStep, 2: sizeStep, 3: toppingsStep, 4: stuffedStep, 5: reviewStep };
        const last = b.step === 5;
        const estimate = pizzaCents(p);

        const el = h(
            'section',
            { class: 'builder' },
            h(
                'nav',
                { 'aria-label': 'Pizza steps', class: 'rail-wrap' },
                h(
                    'ol',
                    { class: 'rail' },
                    STEPS.map((name, i) => {
                        const n = i + 1;
                        const current = n === b.step;
                        const done = !current && stepValid(n, p) && n < b.step;
                        return h(
                            'li',
                            { class: `rail-item${current ? ' is-current' : ''}${done ? ' is-done' : ''}` },
                            h(
                                'button',
                                {
                                    type: 'button',
                                    class: 'rail-btn',
                                    fk: `rail-${n}`,
                                    'aria-current': current ? 'step' : null,
                                    disabled: !canGoTo(n, p),
                                    onClick: () => goStep(n),
                                },
                                h('span', { class: 'rail-num', 'aria-hidden': 'true' }, done ? '✓' : String(n)),
                                h('span', {}, name),
                            ),
                        );
                    }),
                ),
                h('button', { type: 'button', class: 'link-btn', fk: 'leave', disabled: s.busy, onClick: () => ctx.go('order') }, 'Back to order'),
            ),
            h('div', { class: 'panel' }, bodies[b.step](ctx, p)),
            h(
                'div',
                { class: 'builder-bar' },
                h('p', { class: 'estimate', 'aria-live': 'polite' }, h('span', { class: 'estimate-label' }, 'Estimated price'), price(estimate)),
                h(
                    'div',
                    { class: 'bar-actions' },
                    button({ label: 'Back', variant: 'secondary', fk: 'step-back', disabled: s.busy, onClick: () => goStep(b.step - 1) }),
                    last
                        ? button({ label: 'Add to order', fk: 'step-next', disabled: !stepValid(5, p) || s.busy, loading: s.busyOp === 'add', onClick: addToOrder })
                        : button({
                            label: 'Next',
                            fk: 'step-next',
                            disabled: !stepValid(b.step, p),
                            // On the toppings step, a certain combination leaves for the game instead of moving on.
                            onClick: () => (b.step === 3 && eggUnlocked(p, b.signatureId) ? window.location.assign(EGG_PAGE) : goStep(b.step + 1)),
                        }),
                ),
            ),
        );
        return { el };
    },
};

// ---------- step 0: where to start ----------

function entryStep(ctx, goStep) {
    const start = (sig) => {
        builder.pizza = sig ? pizzaFromSignature(sig) : blankPizza();
        builder.signatureId = sig ? sig.id : null;
        goStep(1);
    };
    const ingredients = (pizza) => pizzaDetails(pizza).map(([, text]) => text).join(', ');

    return h(
        'section',
        { class: 'builder' },
        heading(1, 'Add a pizza'),
        h('p', { class: 'lede' }, 'Start from scratch or from a signature pie. Every choice stays changeable.'),
        h(
            'div',
            { class: 'cards' },
            h(
                'button',
                { type: 'button', class: 'card card-own', fk: 'own', onClick: () => start(null) },
                h('span', { class: 'card-name' }, 'Build your own'),
                h('span', { class: 'card-body' }, 'Choose the crust, size, toppings and sauce yourself.'),
            ),
            SIGNATURE_PIZZAS.map((sig) => {
                const pizza = pizzaFromSignature(sig);
                return h(
                    'button',
                    { type: 'button', class: 'card', fk: `sig-${sig.id}`, onClick: () => start(sig) },
                    h('span', { class: 'card-name' }, sig.name),
                    h('span', { class: 'card-tag' }, sig.tagline),
                    h('span', { class: 'card-body' }, `${pizzaHeadline({ ...pizza, stuffedCrust: false })}. ${ingredients(pizza)}.`),
                    h('span', { class: 'card-price' }, `From ${formatCents(pizzaCents(pizza))}`),
                );
            }),
        ),
        h('div', { class: 'form-bar' }, h('span'), button({ label: 'Back to order', variant: 'secondary', fk: 'back', onClick: () => ctx.go('order') })),
    );
}

// ---------- steps 1-5 ----------

function crustStep(ctx, p) {
    return h(
        'div',
        {},
        heading(1, 'Select your crust'),
        selectField({
            id: 'crust',
            label: 'Crust',
            options: CRUSTS,
            value: p.crustType,
            placeholder: 'Choose a crust',
            fk: 'crust',
            onChange: (v) => {
                p.crustType = v;
                ctx.rerender();
            },
        }),
    );
}

function sizeStep(ctx, p) {
    return h(
        'div',
        {},
        heading(1, 'Pizza size'),
        selectField({
            id: 'size',
            label: 'Size',
            options: SIZES.map((x) => ({ key: x.key, label: `${x.label}, ${formatCents(PIZZA_CENTS[x.key].base)}` })),
            value: p.size,
            placeholder: 'Choose a size',
            hint: 'The price shown is the base price. Meats and cheeses cost extra; everything else is included.',
            fk: 'size',
            onChange: (v) => {
                p.size = v;
                ctx.rerender();
            },
        }),
    );
}

function toppingsStep(ctx, p) {
    return h(
        'div',
        {},
        heading(1, 'Toppings'),
        h('p', { class: 'lede' }, 'Add as many as you like. Any topping can be made extra.'),
        toppingGroup(ctx, p, { id: 'meats', field: 'meats', title: 'Meat', noun: 'meat', catalog: MEATS, premium: { add: 'meat', extra: 'extraMeat' } }),
        toppingGroup(ctx, p, { id: 'cheeses', field: 'cheeses', title: 'Cheese', noun: 'cheese', catalog: CHEESES, premium: { add: 'cheese', extra: 'extraCheese' } }),
        toppingGroup(ctx, p, { id: 'toppings', field: 'toppings', title: 'Other toppings', noun: 'topping', catalog: TOPPINGS, premium: null }),
        h(
            'fieldset',
            { class: 'group' },
            h('legend', {}, 'Select sauce'),
            selectField({
                id: 'sauce',
                label: 'Sauce',
                options: SAUCES,
                value: p.pizzaSauce,
                placeholder: 'Choose a sauce',
                fk: 'sauce',
                onChange: (v) => {
                    p.pizzaSauce = v;
                    ctx.rerender();
                },
            }),
        ),
    );
}

/** A dropdown of toppings not yet chosen, and a chip per chosen topping with an Extra checkbox. */
function toppingGroup(ctx, p, { id, field, title, noun, catalog, premium }) {
    const chosen = p[field];
    const prices = PIZZA_CENTS[p.size];
    const addCents = premium ? prices[premium.add] : 0;
    const extraCents = premium ? prices[premium.extra] : 0;
    const available = catalog.filter((c) => !chosen[c.key]);

    const picker = available.length
        ? selectField({
            id: `${id}-add`,
            label: `Add a ${noun}`,
            options: available.map((c) => ({ key: c.key, label: premium ? `${c.label} (+${formatCents(addCents)})` : c.label })),
            placeholder: `Choose a ${noun}`,
            fk: `${id}-add`,
            onChange: (key) => {
                if (!key) return;
                chosen[key] = 'on';
                ctx.rerender();
            },
        })
        : h('p', { class: 'field-hint' }, `Every ${noun} on the menu is on this pizza.`);

    const picked = catalog.filter((c) => chosen[c.key]);
    return h(
        'fieldset',
        { class: 'group' },
        h('legend', {}, title),
        picker,
        picked.length > 0 &&
        h(
            'ul',
            { class: 'chips', 'aria-label': `${title} on this pizza` },
            picked.map((c) =>
                h(
                    'li',
                    { class: `chip${chosen[c.key] === 'extra' ? ' is-extra' : ''}` },
                    h('span', { class: 'chip-name' }, c.label),
                    h(
                        'label',
                        { class: 'check' },
                        h('input', {
                            type: 'checkbox',
                            checked: chosen[c.key] === 'extra',
                            fk: `${id}-extra-${c.key}`,
                            onChange: (e) => {
                                chosen[c.key] = e.target.checked ? 'extra' : 'on';
                                ctx.rerender();
                            },
                        }),
                        premium ? `Extra +${formatCents(extraCents)}` : 'Extra (included)',
                    ),
                    h(
                        'button',
                        {
                            type: 'button',
                            class: 'link-btn',
                            'aria-label': `Remove ${c.label}`,
                            fk: `${id}-remove-${c.key}`,
                            onClick: () => {
                                delete chosen[c.key];
                                ctx.rerender({ focus: `${id}-add` });
                            },
                        },
                        'Remove',
                    ),
                ),
            ),
        ),
    );
}

function stuffedStep(ctx, p) {
    const option = (value, text) =>
        h(
            'label',
            { class: `choice${p.stuffedCrust === value ? ' is-selected' : ''}` },
            h('input', {
                type: 'radio',
                name: 'stuffed',
                checked: p.stuffedCrust === value,
                fk: `stuffed-${value ? 'yes' : 'no'}`,
                onChange: () => {
                    p.stuffedCrust = value;
                    ctx.rerender();
                },
            }),
            h('span', {}, text),
        );
    return h(
        'div',
        {},
        heading(1, 'Would you like the pizza with stuffed crust?'),
        h('fieldset', { class: 'choices' }, h('legend', { class: 'sr-only' }, 'Stuffed crust'), option(true, 'Yes'), option(false, 'No')),
        h('p', { class: 'field-hint' }, 'Stuffed crust is included in the price.'),
    );
}

function reviewStep(ctx, p) {
    return h(
        'div',
        {},
        heading(1, 'Review your pizza'),
        h('div', { class: 'review' }, h('p', { class: 'line-headline' }, pizzaHeadline(p)), h('dl', { class: 'line-details' }, pizzaDetails(p).map(([name, text]) => [h('dt', {}, name), h('dd', {}, text)]))),
        h('p', { class: 'field-hint' }, 'The price shown is an estimate. The order service sets the final price when you add the pizza.'),
    );
}