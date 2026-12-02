// Signature pizzas are templates: choosing one pre-fills the builder, and the customer can change
// anything. They are built only from ingredients the backend knows. The backend stores ingredients,
// not names, so a signature pizza is saved as an ordinary pizza.
//
// Differences from the brief's recipes (the backend menu wins):
//   Margherita: "Tomatoes" -> heirloom tomato slices; olive oil is not on the backend menu.
//   Veggie:     "Spinach" is not on the backend menu -> mushrooms; "Onions" -> red onion.
//
// Stuffed crust is deliberately left unanswered: every pizza asks the question.

export const SIGNATURE_PIZZAS = [
  {
    id: 'margherita',
    name: 'Margherita',
    tagline: 'Standard issue.',
    size: 'MEDIUM',
    crustType: 'REGULAR',
    pizzaSauce: 'MARINARA',
    meats: {},
    cheeses: { MOZZARELLA: 'on' },
    toppings: { HEIRLOOM_TOMATO_SLICES: 'on', BASIL_LEAVES: 'on' },
  },
  {
    id: 'veggie',
    name: 'Veggie',
    tagline: 'Lights out for the meat.',
    size: 'PERSONAL',
    crustType: 'REGULAR',
    pizzaSauce: 'MARINARA',
    meats: {},
    cheeses: { MOZZARELLA: 'on' },
    toppings: { BELL_PEPPERS: 'on', KALAMATA_OLIVES: 'on', RED_ONION: 'on', MUSHROOMS: 'on' },
  },
];

export function blankPizza() {
  return {
    kind: 'pizza',
    size: '',
    crustType: '',
    pizzaSauce: '',
    stuffedCrust: null,
    meats: {},
    cheeses: {},
    toppings: {},
  };
}

export function pizzaFromSignature(sig) {
  return {
    kind: 'pizza',
    size: sig.size,
    crustType: sig.crustType,
    pizzaSauce: sig.pizzaSauce,
    stuffedCrust: null,
    meats: { ...sig.meats },
    cheeses: { ...sig.cheeses },
    toppings: { ...sig.toppings },
  };
}
