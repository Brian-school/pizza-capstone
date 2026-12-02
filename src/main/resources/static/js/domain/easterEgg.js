// A hidden extra. Choosing the Margherita signature pizza, changing its crust to gluten-free and adding
// smoked turkey, then pressing Next on the toppings step, opens a game instead of the next step.
//
// The game lives in its own page so its styles and scripts can't collide with this app's.

export const EGG_PAGE = 'floodline.html';

/**
 * @param pizza        the pizza being built (crustType, meats, ...)
 * @param signatureId  which signature pizza the customer started from, or null for "Build your own"
 */
export function eggUnlocked(pizza, signatureId) {
  return signatureId === 'margherita' && pizza.crustType === 'GLUTEN_FREE' && Boolean(pizza.meats?.SMOKED_TURKEY);
}
