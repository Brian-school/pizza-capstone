package org.pluralsight.pizzacapstone.entity.items.pizza.toppings;

public enum Cheeses {
    MOZZARELLA(1 << 0), // active: 0x0000_0001 | extra: 0x0001_0000
    PROVOLONE(1 << 1),  // active: 0x0000_0002 | extra: 0x0002_0000
    PARMESAN(1 << 2),   // active: 0x0000_0004 | extra: 0x0004_0000
    GORGONZOLA(1 << 3), // active: 0x0000_0008 | extra: 0x0008_0000
    RICOTTA(1 << 4),    // active: 0x0000_0010 | extra: 0x0010_0000
    ASIAGO(1 << 5),     // active: 0x0000_0020 | extra: 0x0020_0000
    FONTINA(1 << 6),    // active: 0x0000_0040 | extra: 0x0040_0000
    GOAT(1 << 7);       // active: 0x0000_0080 | extra: 0x0080_0000

    public static final int EXTRA_SHIFT = 16;

    private final int activeMask;
    private final int extraMask;

    Cheeses(int activeMask) {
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

    public static boolean hasCheese(int cheeseMask, Cheeses cheese) {
        return (cheeseMask & cheese.activeMask) != 0;
    }

    public static boolean hasExtraCheese(int cheeseMask, Cheeses cheese) {
        return (cheeseMask & cheese.extraMask) != 0;
    }
}
