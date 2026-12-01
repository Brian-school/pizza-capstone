package org.pluralsight.pizzacapstone.exception;

import java.util.UUID;

public class OrderNotFoundException extends RuntimeException {
    private final UUID id;

    public OrderNotFoundException(UUID id) {
        super(
                String.format("Order with ID \"%s\" does not exist", id)
        );
        this.id = id;
    }

    public UUID getId() {
        return this.id;
    }
}
