FROM maven:3.9-eclipse-temurin-21 AS compilacao
# PostgreSQL de teste exige usuário não privilegiado.
RUN groupadd -r kiwi-build && useradd -m -g kiwi-build kiwi-build \
    && mkdir -p /app /home/kiwi-build/.m2 \
    && chown -R kiwi-build:kiwi-build /app /home/kiwi-build
ENV MAVEN_CONFIG=/home/kiwi-build/.m2
WORKDIR /app
COPY --chown=kiwi-build:kiwi-build pom.xml .
COPY --chown=kiwi-build:kiwi-build src src
USER kiwi-build
RUN mvn -B verify

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd -r kiwi && useradd -r -g kiwi kiwi
COPY --from=compilacao /app/target/kiwi-backend-0.1.0.jar aplicativo.jar
USER kiwi
EXPOSE 8080
ENTRYPOINT ["java","-jar","aplicativo.jar"]
