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

    @PostMapping
    public ResponseEntity<Order> createOrder(
            @RequestBody Order newOrder
    ) {
        newOrder = orderService.createOrder(newOrder);
        return new ResponseEntity<>(newOrder, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<Order>> listOrders() {
        List<Order> orders = orderService.listOrders();
        return ResponseEntity.ok(orders);
    }

    @PutMapping(path = "/{orderID}")
    public ResponseEntity<Order> updateOrder(
            @PathVariable UUID orderID,
            @Valid @RequestBody Order order
    ) {
        order = orderService.updateOrder(orderID, order);
        return ResponseEntity.ok(order);
    }

    /*
    *     @DeleteMapping(path = "/{taskId}")
    public void deleteTask(@PathVariable UUID taskId) {
        taskService.deleteTask(taskId);
    }
    * */

    @DeleteMapping(path = "/{orderID}")
    public void deleteOrder(@PathVariable UUID orderID) {
        orderService.deleteOrder(orderID);
    }
}
