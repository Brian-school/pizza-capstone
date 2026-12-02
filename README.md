# Salami Sergeant Guiseppe's Pies

A pizza ordering app: a Spring Boot REST backend and a web frontend, packaged together in a single Docker image.

## Backend

A Java 27 / Spring Boot 4.2 service that stores and prices pizza orders.

- An order contains pizzas, drinks and garlic knots.
- The REST API lives at `/api/v1/Orders`: `POST` creates an order, `GET` lists all orders, `PUT /{id}` updates an order, and `DELETE /{id}` cancels one.
- The server works out each item's price and the order total, and stamps the order with the time it was last updated.
- Requests are validated, and errors come back as JSON with a readable message.
- Data is kept in an in-memory H2 database through Spring Data JPA, so orders are cleared whenever the app stops.

## Frontend

The frontend is vibe coded. It is a plain HTML, CSS and JavaScript single-page app with no build step, served by the Spring Boot app itself from `src/main/resources/static`. Customers start an order, build pizzas step by step (from scratch or from a signature pizza), add drinks and garlic knots, check out, and can look back at past orders.

## Running with Docker

You only need Docker installed. Java and Maven are not required, because the image builds the app itself. The first build takes a few minutes.

### 1. Build the image (both methods)

From the project folder, the one containing the `Dockerfile`:

```
docker build -t pizza-shop .
```

### 2a. Run from the command line

```
docker run --rm -p 8080:8080 pizza-shop
```

Open http://localhost:8080. Press `Ctrl+C` in that terminal to stop it.

### 2b. Run from Docker Desktop

1. Open Docker Desktop and go to **Images**.
2. Find `pizza-shop` and click **Run** (the play button).
3. Expand **Optional settings**, set **Host port** to `8080`, then click **Run**.
4. Open http://localhost:8080. Use the **Containers** tab to stop or delete the container.

### After changing the code

Docker doesn't update a container that is already running. Stop the old container, run the build command again, then start a new container from the fresh image. Hard refresh the browser (`Ctrl+Shift+R`, or `Cmd+Shift+R` on Mac) so it doesn't show a cached copy of the old page.
