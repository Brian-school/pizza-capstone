package org.pluralsight.pizzacapstone.controller;

import org.pluralsight.pizzacapstone.service.OrderService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController   // tells spring that this class handles the REST API
@RequestMapping(path = "api/v1/tasks")
public class OrderController {
    // don't need a mapper since we aren't working with DTOs
    private final OrderService orderService;
}
