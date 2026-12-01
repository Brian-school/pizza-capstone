package org.pluralsight.pizzacapstone.entity.items.sides.garlicKnot;

import jakarta.persistence.Entity;
import org.pluralsight.pizzacapstone.entity.MenuItem;
import org.pluralsight.pizzacapstone.entity.Order;


import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

@Entity
public class GarlicKnot extends MenuItem {

    public GarlicKnot() {

    }

    public GarlicKnot(UUID id) {
        super(id);
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        GarlicKnot gk = (GarlicKnot) o;
        return Objects.equals(super.getId(), gk.getId());
    }

    @Override
    public BigDecimal getPrice() {
        return new BigDecimal("1.50");
    }
}
