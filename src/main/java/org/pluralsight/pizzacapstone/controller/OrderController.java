package org.pluralsight.pizzacapstone.controller;

import jakarta.validation.Valid;
import org.pluralsight.pizzacapstone.entity.Order;
import org.pluralsight.pizzacapstone.service.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping(path = "api/v1/Orders")
public class OrderController {
    // don't need a mapper since we aren't working with DTOs
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // A new order is created by the frontend when the user adds a single item to their order. the frontend then
    // sends down an order object with the item(s) in the list in the order object. For the price and orderTime
    // objects inside the order object, the frontend will send down BigDecimal and LocalDateTime objects which are
    // initialized to some placeholder value.
    @PostMapping
    public ResponseEntity<Order> createOrder(
            @Valid @RequestBody Order newOrder
    ) {
        newOrder = orderService.createOrder(newOrder);
        return new ResponseEntity<>(newOrder, HttpStatus.CREATED);
    }

    // A list of orders bing sent to the frontend is only done when the use wants to see all previous orders.
    @GetMapping
    public ResponseEntity<List<Order>> listOrders() {
        List<Order> orders = orderService.listOrders();
        return ResponseEntity.ok(orders);
    }

    // An order is updated, i.e. the frontend sends down an update order request, whenever a user adds anything to
    // their in-progress order.
    @PutMapping(path = "/{orderID}")
    public ResponseEntity<Order> updateOrder(
            @PathVariable UUID orderID,
            @Valid @RequestBody Order order
    ) {
        order = orderService.updateOrder(orderID, order);
        return ResponseEntity.ok(order);
    }

    // an order is only deleted when the user cancels their in-progress order. once an order is finalized,
    // it cannot be deleted.
    @DeleteMapping(path = "/{orderID}")
    public void deleteOrder(@PathVariable UUID orderID) {
        orderService.deleteOrder(orderID);
    }
}
