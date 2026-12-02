package org.pluralsight.pizzacapstone.service.impl;

import org.pluralsight.pizzacapstone.entity.MenuItem;
import org.pluralsight.pizzacapstone.entity.Order;
import org.pluralsight.pizzacapstone.exception.OrderNotFoundException;
import org.pluralsight.pizzacapstone.repository.OrderRepository;
import org.pluralsight.pizzacapstone.service.OrderService;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class OrderServiceImpl implements OrderService {

    OrderRepository orderRepository;

    public OrderServiceImpl(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Override
    public Order createOrder(Order order) {
        // when a new order is sent down from the frontend, a few things are expected to be the case:
        //
        // one, the price will be initialized to 0.00 since it's a bigdecimal, the application expects some object to
        // be sent down, and it's going ot be replaced in the service layer anyway (that's where we are now)
        //
        // two, the data field for the orderTime variable should similarly be initialized but to some random or minimum
        // value since it's going to be overwritten anyway in the service layer (again, here)

        // this sets the price based on all items inside the order.
        order.updatePrice();

        order.setOrderTime(LocalDateTime.now());
        return orderRepository.save(order);
    }


    @Override
    public List<Order> listOrders() {
        return orderRepository.findAll(Sort.by(Sort.Direction.DESC, "OrderTime"));
    }



    @Override
    public Order updateOrder(UUID orderID, Order updatedOrder) {
        Order order = orderRepository.findById(orderID)
                .orElseThrow(() -> new OrderNotFoundException(orderID));

        // vibecoded solution.

        // Items already on the order are reused as-is: they are only ever added or removed, never edited.
        Map<UUID, MenuItem> existing = new HashMap<>();
        for (MenuItem item : order.getItems()) {
            existing.put(item.getId(), item);
        }

        List<MenuItem> next = new ArrayList<>();
        for (MenuItem incoming : updatedOrder.getItems()) {
            MenuItem kept = (incoming.getId() == null) ? null : existing.get(incoming.getId());
            if (kept == null) {
                incoming.setId(null);
                kept = incoming;
            }
            next.add(kept);
        }

        order.getItems().clear();
        order.getItems().addAll(next);
        order.setOrderTime(LocalDateTime.now());
        order.updatePrice();
        return orderRepository.save(order);
    }

    @Override
    public void deleteOrder(UUID orderID) {
        orderRepository.deleteById(orderID);
    }
}
