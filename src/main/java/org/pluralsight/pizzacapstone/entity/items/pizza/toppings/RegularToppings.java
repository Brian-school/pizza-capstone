package org.pluralsight.pizzacapstone.entity.items.pizza.toppings;

public enum RegularToppings {
    BELL_PEPPERS(1 << 0),           // active: 0x0000_0001 | extra: 0x0001_0000
    PINEAPPLE(1 << 1),              // active: 0x0000_0002 | extra: 0x0002_0000
    BASIL_LEAVES(1 << 2),           // active: 0x0000_0004 | extra: 0x0004_0000
    ROASTED_GARLIC(1 << 3),         // active: 0x0000_0008 | extra: 0x0008_0000
    HEIRLOOM_TOMATO_SLICES(1 << 4), // active: 0x0000_0010 | extra: 0x0010_0000
    PEPPERONCINI(1 << 5),           // active: 0x0000_0020 | extra: 0x0020_0000
    WHITE_ONION(1 << 6),            // active: 0x0000_0040 | extra: 0x0040_0000
    RED_ONION(1 << 7),              // active: 0x0000_0080 | extra: 0x0080_0000
    ARTICHOKE_HEARTS(1 << 8),       // active: 0x0000_0100 | extra: 0x0100_0000
    MUSHROOMS(1 << 9),              // active: 0x0000_0200 | extra: 0x0200_0000
    KALAMATA_OLIVES(1 << 10),       // active: 0x0000_0400 | extra: 0x0400_0000
    SUN_DRIED_TOMATOES(1 << 11),     // active: 0x0000_0800 | extra: 0x0800_0000
    ROASTED_RED_PEPPERS(1 << 12);    // active: 0x0000_1000 | extra: 0x1000_0000

    public static final int EXTRA_SHIFT = 16;

    private final int activeMask;
    private final int extraMask;

    RegularToppings(int activeMask) {
        this.activeMask = activeMask;
        this.extraMask = activeMask << EXTRA_SHIFT;
    }

    public int getActiveMask() {
        return activeMask;
    }

    public int getExtraMask() {
        return extraMask;
    }

    public int combinedMask() {
        return activeMask | extraMask;
    }

    public static boolean hasTopping(int toppingMask, RegularToppings topping) {
        return (toppingMask & topping.activeMask) != 0;
    }

    public static boolean hasExtraTopping(int toppingMask, RegularToppings topping) {
        return (toppingMask & topping.extraMask) != 0;
    }
}
