package org.pluralsight.pizzacapstone.entity;


import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "Orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinTable(name = "Order_MenuItem", joinColumns = @JoinColumn(name = "Orders_id"), inverseJoinColumns = @JoinColumn(name = "MenuItem_id"))
    @OrderColumn(name = "item_position")
    @NotNull
    private List<MenuItem> items;

    @Column(name = "Price", nullable = false)
    private BigDecimal price;

    @Column(name = "OrderTime", nullable = false)
    private LocalDateTime orderTime;

    public Order() {
    }

    public Order(UUID id, List<MenuItem> items, BigDecimal price, LocalDateTime orderTime) {
        this.id = id;
        this.items = items;
        this.price = price;
        this.orderTime = orderTime;
    }

    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Order order = (Order) o;
        return Objects.equals(id, order.id);
    }

    public void updatePrice() {
        BigDecimal price = new BigDecimal(0);
        for (MenuItem menuItem : this.items) {
            price = price.add(menuItem.getPrice());
        }
        this.price = price;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public List<MenuItem> getItems() {
        return items;
    }

    public void setItems(List<MenuItem> items) {
        this.items = items;
    }

    public LocalDateTime getOrderTime() {
        return orderTime;
    }

    public void setOrderTime(LocalDateTime orderTime) {
        this.orderTime = orderTime;
    }
}
