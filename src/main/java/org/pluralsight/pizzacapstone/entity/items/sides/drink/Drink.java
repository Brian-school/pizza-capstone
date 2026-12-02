package org.pluralsight.pizzacapstone.entity.items.sides.drink;

import jakarta.persistence.*;
import org.pluralsight.pizzacapstone.entity.MenuItem;
import org.pluralsight.pizzacapstone.entity.Order;

import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

@Entity
public class Drink extends MenuItem {

    @Enumerated(EnumType.STRING)
    @Column(name = "drinkChoice", nullable = false)
    private DrinkChoice drinkChoice;

    @Enumerated(EnumType.STRING)
    @Column(name = "drinkSize", nullable = false)
    private DrinkSize drinkSize;

    public Drink() {
    }

    public Drink(UUID id, DrinkChoice drinkChoice, DrinkSize drinkSize) {
        super(id);
        this.drinkChoice = drinkChoice;
        this.drinkSize = drinkSize;
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Drink drink = (Drink) o;
        return Objects.equals(super.getId(), drink.getId());
    }

    @Override
    public BigDecimal getPrice() {
        // assuming all different varieties of soft drink are the same price
        BigDecimal drinkPrice;
        if (this.drinkSize.equals(DrinkSize.LARGE)) {
            drinkPrice = new BigDecimal("3.00");
        } else if (this.drinkSize.equals(DrinkSize.MEDIUM)) {
            drinkPrice = new BigDecimal("2.50");
        } else if (this.drinkSize.equals(DrinkSize.SMALL)) {
            drinkPrice = new BigDecimal("2.00");
        } else {
            throw new RuntimeException("Drink size "+this.drinkSize+" not accepted!");
        }

        return drinkPrice;
    }

    public DrinkChoice getDrinkChoice() {
        return drinkChoice;
    }

    public void setDrinkChoice(DrinkChoice drinkChoice) {
        this.drinkChoice = drinkChoice;
    }

    public DrinkSize getDrinkSize() {
        return drinkSize;
    }

    public void setDrinkSize(DrinkSize drinkSize) {
        this.drinkSize = drinkSize;
    }
}
