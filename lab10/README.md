# SEG3102 Lab 10 – Containers

Haojian (Jace) Wang 300411829, github username: whj1an

The Lab 7 Bookstore application (Angular client, Spring Boot REST API, MySQL) packaged as Docker
containers, run with Docker Compose, and deployed to a local Kubernetes cluster with Minikube.

| Folder | Description |
|---|---|
| `books-rest-api/` | Spring Boot (Kotlin) REST API + `Dockerfile` |
| `book-store/` | Angular client + `Dockerfile`, `entrypoint.sh` |
| `docker/` | `docker-compose.yml` |
| `k8s/` | Kubernetes Deployments, Services, PersistentVolume and PersistentVolumeClaim |

## Changes from Lab 7

**Server (`books-rest-api`)**
- `Dockerfile`: multi-stage build (`gradle:jdk21-alpine` → `eclipse-temurin:21-jdk-alpine`).
- `application.properties`: MySQL host, database, user and password come from the environment variables
  `MYSQL_HOST`, `MYSQL_DB`, `MYSQL_USER`, `MYSQL_PASSWORD` (defaults: `localhost`, `booksDb`, `root`, `root`).
- `ApiController`: CORS also allows `http://localhost:4100` (port of the containerized client).

**Client (`book-store`)**
- `Dockerfile`: multi-stage build (`node:24-alpine` → `nginx:alpine`). Angular 22 needs Node 22.22+ or 24.
- `public/assets/env.template.json`: template with the `${API_URL}` placeholder.
- `public/assets/env.json`: default values used by `ng serve`.
- `entrypoint.sh`: generates `env.json` from the template with `envsubst`, then starts Nginx.
- `src/main.ts`: loads `/assets/env.json` before bootstrapping and stores it in `window.env`.
- `src/app/api-url.ts`: reads the API URL from `window.env`; used by `BooksService` and `AuthorsService`.

## 1. Docker

```bash
# Server image
cd books-rest-api
docker image build --network=host -t books-rest-api:latest .

# Network and MySQL
docker network create mysql-network
docker container run -d --name mysqldb --network mysql-network \
  -v mysql-data:/var/lib/mysql \
  -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=booksDb \
  mysql:9

# Server (wait ~20 s for MySQL to initialize first)
docker container run -d --network mysql-network --name booksserver \
  -e MYSQL_USER=root -e MYSQL_PASSWORD=root -e MYSQL_DB=booksDb -e MYSQL_HOST=mysqldb \
  -p 8080:8080 books-rest-api:latest
docker container ls                                   # Q1

# Client image and container
cd ../book-store
docker image build -t books-api-client:latest .
docker container run -d --name booksclient \
  -e API_URL='http://localhost:8080/books-api/' \
  -p 4100:80 books-api-client:latest
docker container ls                                   # Q2
```

Application: http://localhost:4100

Clean up before using Docker Compose (ports 3306/8080/4100 must be free):

```bash
docker container stop booksclient booksserver mysqldb
docker container rm booksclient booksserver mysqldb
```

## 2. Docker Compose

```bash
cd docker
docker compose up -d --build                          # Q3
docker compose down
```

## 3. Kubernetes (Minikube)

```bash
minikube start
minikube image load books-rest-api:latest
minikube image load books-api-client:latest

cd k8s
kubectl apply -f .                                    # Q4
kubectl get deployments                               # Q5

# In two separate terminals (keep them open)
kubectl port-forward service/booksserver 8080:8080
kubectl port-forward service/booksapp 4100:4100

kubectl get pods                                      # Q6
```

Application: http://localhost:4100

### Pod replacement

```bash
kubectl get pods
kubectl delete pod <one of the booksserver-... pods>
kubectl get pods        # a new booksserver pod replaces the deleted one
```

Clean up:

```bash
kubectl delete -f .
minikube stop
```
