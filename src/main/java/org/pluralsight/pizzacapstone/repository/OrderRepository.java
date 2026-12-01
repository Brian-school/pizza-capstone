package org.pluralsight.pizzacapstone.repository;

import org.pluralsight.pizzacapstone.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID> {
}
