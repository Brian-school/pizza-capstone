package org.pluralsight.pizzacapstone.service;

/*
* public interface TaskService {

    Task createTask(CreateTaskRequest request);

    List<Task> listTasks();

    Task updateTask(UUID taskId, UpdateTaskRequest request);

    void deleteTask(UUID taskId);
}
* */


import org.pluralsight.pizzacapstone.entity.Order;

import java.util.List;
import java.util.UUID;

public interface OrderService {
    Order createOrder(Order order);
    List<Order> listOrders();
    Order updateOrder(UUID orderID, Order updatedOrder);
    void deleteOrder(UUID orderID);
}
