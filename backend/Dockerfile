# Build stage
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

# Copy Maven configuration and the wrapper before application source so
# dependency downloads stay in a separate Docker layer.
COPY pom.xml mvnw settings.xml ./
COPY .mvn .mvn

ENV MVNW_REPOURL=https://maven-central.storage-download.googleapis.com/maven2

# Resolve dependencies with retries. Maven Central sometimes returns HTTP 429.
RUN chmod +x mvnw \
    && attempt=1 \
    && until ./mvnw -s /app/settings.xml -B \
        -Dmaven.wagon.http.retryHandler.count=5 \
        -Daether.connector.http.retryHandler.count=5 \
        -Daether.connector.http.retryHandler.requestSentEnabled=true \
        dependency:resolve dependency:resolve-plugins; do \
         if [ "$attempt" -ge 4 ]; then \
           echo "Maven dependency resolve failed after ${attempt} attempts"; \
           exit 1; \
         fi; \
         echo "Maven dependency resolve failed (attempt ${attempt}/4). Retrying..."; \
         sleep $((attempt * 10)); \
         attempt=$((attempt + 1)); \
       done

COPY src ./src

# Build Spring Boot application
RUN attempt=1 \
    && until ./mvnw -s /app/settings.xml -B \
        -Dmaven.wagon.http.retryHandler.count=5 \
        -Daether.connector.http.retryHandler.count=5 \
        -Daether.connector.http.retryHandler.requestSentEnabled=true \
        -DskipTests package; do \
         if [ "$attempt" -ge 4 ]; then \
           echo "Maven package failed after ${attempt} attempts"; \
           exit 1; \
         fi; \
         echo "Maven package failed (attempt ${attempt}/4). Retrying..."; \
         sleep $((attempt * 10)); \
         attempt=$((attempt + 1)); \
       done

# Runtime stage
FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

# Start Spring Boot using Render's assigned port
ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]
