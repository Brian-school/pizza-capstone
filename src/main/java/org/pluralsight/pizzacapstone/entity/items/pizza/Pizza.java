package org.pluralsight.pizzacapstone.entity.items.pizza;

import jakarta.persistence.*;
import org.hibernate.type.YesNoConverter;
import org.pluralsight.pizzacapstone.entity.MenuItem;
import org.pluralsight.pizzacapstone.entity.Order;
import org.pluralsight.pizzacapstone.entity.items.pizza.toppings.*;


import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

@Entity
public class Pizza extends MenuItem {

    // The frontend should send this value down as a bitwise OR of every different kind of meat which the user chooses.
    // This will include both the choice of meat itself and the choice of whether to have extra meat. Defined in the
    // meats enum file.
    @Column(name = "meatsMask")
    private int meatsMask;
    // The frontend should send this value down as a bitwise OR of every different kind of cheese which the user chooses.
    // This will include both the choice of cheese itself and the choice of whether to have extra cheese. Defined in the
    // cheeses enum file.
    @Column(name = "cheesesMask")
    private int cheesesMask;
    // The frontend should send this value down as a bitwise OR of every different kind of regular topping which the user chooses.
    // This will include both the choice of topping itself and the choice of whether to have extra of that topping. Defined in the
    // RegularToppings enum file.
    @Column(name = "regularToppingsMask")
    private int regularToppingsMask;

    // whether the user chooses to have stuffed crust
    @Column(name = "stuffedCrust")
    @Convert(converter = YesNoConverter.class) // stores in the database as a yes or no rather than default boolean
    private boolean stuffedCrust;

    @Enumerated(EnumType.STRING)
    @Column(name = "size", nullable = false)
    private PizzaSize size;

    @Enumerated(EnumType.STRING)
    @Column(name = "pizzaSauce", nullable = false)
    private PizzaSauce pizzaSauce;

    @Enumerated(EnumType.STRING)
    @Column(name = "crustType", nullable = false)
    private CrustType crustType;

    public Pizza(UUID id, int meatsMask, int cheesesMask, int regularToppingsMask, boolean stuffedCrust, PizzaSize size, PizzaSauce pizzaSauce, CrustType crustType) {
        super(id);
        this.meatsMask = meatsMask;
        this.cheesesMask = cheesesMask;
        this.regularToppingsMask = regularToppingsMask;
        this.stuffedCrust = stuffedCrust;
        this.size = size;
        this.pizzaSauce = pizzaSauce;
        this.crustType = crustType;
    }

    public Pizza () {

    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Pizza pizza = (Pizza) o;
        return Objects.equals(super.getId(), pizza.getId());
    }

    private BigDecimal getMeatCost(BigDecimal sizeCost, BigDecimal extraCost) {
        int num_meats = 0;
        for (Meats meats : Meats.values()) {
            if ((meatsMask & meats.getActiveMask()) != 0) {
                num_meats++;
            }
        }

        BigDecimal meatCost = sizeCost.multiply(BigDecimal.valueOf(num_meats));
        int numExtraMeats = 0;
        for (Meats meats : Meats.values()) {
            if ((meatsMask & meats.getExtraMask()) != 0) {
                numExtraMeats++;
            }
        }

        meatCost = meatCost.add(extraCost.multiply(BigDecimal.valueOf(numExtraMeats)));
        return meatCost;
    }

    private BigDecimal getCheeseCost(BigDecimal sizeCost, BigDecimal extraCost) {
        int num_cheeses = 0;
        for (Cheeses cheeses : Cheeses.values()) {
            if ((cheesesMask & cheeses.getActiveMask()) != 0) {
                num_cheeses++;
            }
        }
        BigDecimal cheeseCost = sizeCost.multiply(BigDecimal.valueOf(num_cheeses));

        int numExtraCheeses = 0;
        for (Cheeses cheeses : Cheeses.values()) {
            if ((cheesesMask & cheeses.getExtraMask()) != 0) {
                numExtraCheeses++;
            }
        }

        cheeseCost = cheeseCost.add(extraCost.multiply(BigDecimal.valueOf(numExtraCheeses)));
        return cheeseCost;
    }

    private BigDecimal pricePerSize(String pizza_base_cost, String cost_per_meat, String cost_extra_meat,
                                    String cost_per_cheese, String cost_extra_cheese) {
        // base cost of pizza
        BigDecimal price_per_size = new BigDecimal(pizza_base_cost);
        // calculate meat cost
        price_per_size = price_per_size.add(getMeatCost(new BigDecimal(cost_per_meat), new BigDecimal(cost_extra_meat)));
        // calculate cheese cost
        return price_per_size.add(getCheeseCost(new BigDecimal(cost_per_cheese), new BigDecimal(cost_extra_cheese)));
    }

    @Override
    public BigDecimal getPrice() {
        BigDecimal price;
        if (size.equals(PizzaSize.LARGE)) {
            price = pricePerSize("16.50", "3.00", "1.50", "2.25", ".90");
        } else if (size.equals(PizzaSize.MEDIUM)) {
            price = pricePerSize("12.00", "2.00", "1.00", "1.50", ".60");
        } else if (size.equals(PizzaSize.PERSONAL)) {
            price = pricePerSize("8.50", "1.00", "0.50", "0.75", ".30");
        } else {
            throw new RuntimeException("Pizza object size was not initialized!");
        }

        return price;
    }

    public int getMeatsMask() {
        return meatsMask;
    }

    public void setMeatsMask(int meatsMask) {
        this.meatsMask = meatsMask;
    }

    public int getCheesesMask() {
        return cheesesMask;
    }

    public void setCheesesMask(int cheesesMask) {
        this.cheesesMask = cheesesMask;
    }

    public int getRegularToppingsMask() {
        return regularToppingsMask;
    }

    public void setRegularToppingsMask(int regularToppingsMask) {
        this.regularToppingsMask = regularToppingsMask;
    }

    public boolean isStuffedCrust() {
        return stuffedCrust;
    }

    public void setStuffedCrust(boolean stuffedCrust) {
        this.stuffedCrust = stuffedCrust;
    }

    public PizzaSize getSize() {
        return size;
    }

    public void setSize(PizzaSize size) {
        this.size = size;
    }

    public PizzaSauce getPizzaSauce() {
        return pizzaSauce;
    }

    public void setPizzaSauce(PizzaSauce pizzaSauce) {
        this.pizzaSauce = pizzaSauce;
    }

    public CrustType getCrustType() {
        return crustType;
    }

    public void setCrustType(CrustType crustType) {
        this.crustType = crustType;
    }
}
