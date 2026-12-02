# Salami Sergeant Guiseppe's Pies: backend and frontend in one image.
# Spring Boot serves the frontend from src/main/resources/static, so the one jar contains both.

# ---------- stage 1: build the jar ----------
FROM eclipse-temurin:27-jdk AS build
WORKDIR /build

# Maven wrapper and pom first, then the sources.
COPY mvnw pom.xml ./
COPY .mvn .mvn
COPY src src

# Stop early, with a clear message, if the frontend isn't in the project.
RUN test -f src/main/resources/static/index.html \
    || (echo "Frontend missing: copy the contents of the frontend's public/ folder into src/main/resources/static/" >&2; exit 1)

# The cache mount keeps downloaded Maven files between builds, so rebuilds are quick.
RUN --mount=type=cache,target=/root/.m2 sh mvnw -B -DskipTests package

# ---------- stage 2: run it ----------
FROM eclipse-temurin:27-jre
WORKDIR /app

# Don't run the app as root.
RUN useradd --system --no-create-home --shell /usr/sbin/nologin spring
USER spring

COPY --from=build /build/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
