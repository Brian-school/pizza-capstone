package org.pluralsight.pizzacapstone.service.impl;

import org.pluralsight.pizzacapstone.entity.Order;
import org.pluralsight.pizzacapstone.service.OrderService;

import java.util.List;
import java.util.UUID;

public class OrderServiceImpl implements OrderService {

    @Override
    public Order createOrder(Order order) {
        return null;
    }

    @Override
    public List<Order> listOrders() {
        return List.of();
    }

    @Override
    public Order updateOrder(UUID orderID, Order order) {
        return null;
    }

    @Override
    public void deleteOrder(UUID orderID) {

    }
}
