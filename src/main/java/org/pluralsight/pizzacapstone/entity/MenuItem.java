package org.pluralsight.pizzacapstone.entity;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import jakarta.persistence.*;
import org.pluralsight.pizzacapstone.entity.items.pizza.Pizza;
import org.pluralsight.pizzacapstone.entity.items.sides.drink.Drink;
import org.pluralsight.pizzacapstone.entity.items.sides.garlicKnot.GarlicKnot;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Inheritance(strategy = InheritanceType.TABLE_PER_CLASS)
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, include = JsonTypeInfo.As.PROPERTY, property = "type")
@JsonSubTypes({
        @JsonSubTypes.Type(value = Pizza.class, name = "PIZZA"),
        @JsonSubTypes.Type(value = Drink.class, name = "DRINK"),
        @JsonSubTypes.Type(value = GarlicKnot.class, name = "GARLIC_KNOT")
})
public abstract class MenuItem {
    public MenuItem(UUID id) {
        this.id = id;
    }

    public abstract BigDecimal getPrice();

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    public MenuItem() {
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }
}
