package org.pluralsight.pizzacapstone.entity.items.pizza.toppings;

public enum Meats {
    PEPPERONI(1 << 0),       // active: 0x0000_0001 | extra: 0x0001_0000
    ITALIAN_SAUSAGE(1 << 1), // active: 0x0000_0002 | extra: 0x0002_0000
    STEAK(1 << 2),           // active: 0x0000_0004 | extra: 0x0004_0000
    GROUND_BEEF(1 << 3),     // active: 0x0000_0008 | extra: 0x0008_0000
    MORTADELLA(1 << 4),      // active: 0x0000_0010 | extra: 0x0010_0000
    LAMB_SAUSAGE(1 << 5),    // active: 0x0000_0020 | extra: 0x0020_0000
    PANCETTA(1 << 6),        // active: 0x0000_0040 | extra: 0x0040_0000
    GABAGOOL(1 << 7),        // active: 0x0000_0080 | extra: 0x0080_0000
    SMOKED_TURKEY(1 << 8),   // active: 0x0000_0100 | extra: 0x0100_0000
    COOKED_HAM(1 << 9),      // active: 0x0000_0200 | extra: 0x0200_0000
    BACON(1 << 10);          // active: 0x0000_0400 | extra: 0x0400_0000

    public static final int EXTRA_SHIFT = 16;

    private final int activeMask;
    private final int extraMask;

    Meats(int activeMask) {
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

    public static boolean hasTopping(int orderMask, Meats topping) {
        return (orderMask & topping.activeMask) != 0;
    }

    public static boolean hasExtraTopping(int orderMask, Meats topping) {
        return (orderMask & topping.extraMask) != 0;
    }
}