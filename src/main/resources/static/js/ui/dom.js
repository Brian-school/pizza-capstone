// A tiny element builder: h('button', { class: 'btn', onClick: fn }, 'Label', childElement)
//   class, dataset, on<Event> handlers, and attributes work as you'd expect.
//   fk="name" marks an element so keyboard focus survives a re-render (see main.js).
//   value / checked / disabled are set as properties, after children are in place.

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  const late = [];
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'fk') el.dataset.fk = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'value' || key === 'checked' || key === 'disabled') late.push([key, value]);
    else el.setAttribute(key, value === true ? '' : value);
  }
  append(el, children);
  for (const [key, value] of late) el[key] = value;
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** A heading that receives focus when its screen opens (data-heading is how main.js finds it). */
export const heading = (level, text, cls = '') =>
  h(`h${level}`, { class: `heading ${cls}`.trim(), tabindex: '-1', dataset: { heading: '' } }, text);
