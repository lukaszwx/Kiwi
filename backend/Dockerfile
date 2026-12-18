FROM maven:3.9-eclipse-temurin-21 AS compilacao
WORKDIR /app
COPY pom.xml .
COPY src src
RUN mvn -B package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd -r kiwi && useradd -r -g kiwi kiwi
COPY --from=compilacao /app/target/kiwi-backend-0.1.0.jar aplicativo.jar
USER kiwi
EXPOSE 8080
ENTRYPOINT ["java","-jar","aplicativo.jar"]
