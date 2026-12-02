// The menu, copied from the backend enums (see README: "Keeping the catalog in sync").
//
// ORDER MATTERS for MEATS, CHEESES and TOPPINGS: the position of a topping in its list is
// its bit in the backend's bitmask (active bit = 1 << n, extra bit = 1 << (n + 16)).
// Append new toppings at the END of a list, exactly as the backend enum does.

const e = (key, label) => ({ key, label });

export const CRUSTS = [e('REGULAR', 'Regular'), e('GLUTEN_FREE', 'Gluten-free')];

export const SIZES = [
  { key: 'PERSONAL', label: 'Personal 8″', short: 'Personal', inches: 8 },
  { key: 'MEDIUM', label: 'Medium 12″', short: 'Medium', inches: 12 },
  { key: 'LARGE', label: 'Large 16″', short: 'Large', inches: 16 },
];

export const SAUCES = [
  e('MARINARA', 'Marinara'),
  e('ALFREDO', 'Alfredo'),
  e('PESTO', 'Pesto'),
  e('BBQ', 'BBQ'),
  e('BUFFALO', 'Buffalo'),
];

// Premium toppings. Bit order = Meats.java.
export const MEATS = [
  e('PEPPERONI', 'Pepperoni'),
  e('ITALIAN_SAUSAGE', 'Italian sausage'),
  e('STEAK', 'Steak'),
  e('GROUND_BEEF', 'Ground beef'),
  e('MORTADELLA', 'Mortadella'),
  e('LAMB_SAUSAGE', 'Lamb sausage'),
  e('PANCETTA', 'Pancetta'),
  e('GABAGOOL', 'Gabagool'),
  e('SMOKED_TURKEY', 'Smoked turkey'),
  e('COOKED_HAM', 'Cooked ham'),
  e('BACON', 'Bacon'),
];

// Premium toppings. Bit order = Cheeses.java.
export const CHEESES = [
  e('MOZZARELLA', 'Mozzarella'),
  e('PROVOLONE', 'Provolone'),
  e('PARMESAN', 'Parmesan'),
  e('GORGONZOLA', 'Gorgonzola'),
  e('RICOTTA', 'Ricotta'),
  e('ASIAGO', 'Asiago'),
  e('FONTINA', 'Fontina'),
  e('GOAT', 'Goat cheese'),
];

// Regular ("other") toppings, extras are free. Bit order = RegularToppings.java.
export const TOPPINGS = [
  e('BELL_PEPPERS', 'Bell peppers'),
  e('PINEAPPLE', 'Pineapple'),
  e('BASIL_LEAVES', 'Basil leaves'),
  e('ROASTED_GARLIC', 'Roasted garlic'),
  e('HEIRLOOM_TOMATO_SLICES', 'Heirloom tomato slices'),
  e('PEPPERONCINI', 'Pepperoncini'),
  e('WHITE_ONION', 'White onion'),
  e('RED_ONION', 'Red onion'),
  e('ARTICHOKE_HEARTS', 'Artichoke hearts'),
  e('MUSHROOMS', 'Mushrooms'),
  e('KALAMATA_OLIVES', 'Kalamata olives'),
  e('SUN_DRIED_TOMATOES', 'Sun-dried tomatoes'),
  e('ROASTED_RED_PEPPERS', 'Roasted red peppers'),
];

export const DRINK_CHOICES = [
  e('COCA_COLA', 'Coca-Cola'),
  e('DIET_COKE', 'Diet Coke'),
  e('COKE_ZERO', 'Coke Zero'),
  e('PEPSI', 'Pepsi'),
  e('DIET_PEPSI', 'Diet Pepsi'),
  e('SPRITE', 'Sprite'),
  e('STARRY', 'Starry'),
  e('DR_PEPPER', 'Dr Pepper'),
  e('DIET_DR_PEPPER', 'Diet Dr Pepper'),
  e('MOUNTAIN_DEW', 'Mountain Dew'),
  e('FANTA_ORANGE', 'Fanta Orange'),
  e('ROOT_BEER', 'Root beer'),
  e('GINGER_ALE', 'Ginger ale'),
  e('LEMONADE', 'Lemonade'),
  e('ICED_TEA', 'Iced tea'),
];

export const DRINK_SIZES = [e('SMALL', 'Small'), e('MEDIUM', 'Medium'), e('LARGE', 'Large')];

export const MEAT_KEYS = MEATS.map((m) => m.key);
export const CHEESE_KEYS = CHEESES.map((c) => c.key);
export const TOPPING_KEYS = TOPPINGS.map((t) => t.key);

export const has = (list, key) => list.some((entry) => entry.key === key);

/** Display name for a backend value; a value the catalog doesn't know shows its raw name. */
export function labelOf(list, key) {
  const found = list.find((entry) => entry.key === key);
  return found ? found.label : `${key} (unknown)`;
}
