# CampusHelp DevOps CAT 1

CampusHelp is a minimal, privacy-conscious student-support API used to demonstrate Linux administration, networking, Git, Docker, and Kubernetes workflows.

## Application

- `GET /healthz` and `GET /readyz` provide health and readiness responses.
- `GET /api/tickets` lists non-personal sample tickets.
- `POST /api/tickets` accepts validated JSON and stores it in memory for the demo only.
- Requests are size-limited; unsupported routes and invalid payloads receive explicit HTTP errors.

This demonstration has no database, authentication, or durable ticket storage. Do not send real student or sensitive information to it.

## Run and test locally

```bash
node --test app/server.test.js
docker compose up --build -d
curl --fail http://127.0.0.1:18080/healthz
docker compose ps
docker compose logs --tail=20 api
```

The Compose network uses the isolated lab subnet `172.30.26.0/24`, with the API at `172.30.26.10`, gateway `172.30.26.1`, service hostname `campushelp-api`, and host port `18080`.

## Linux service

From Ubuntu/WSL, with `node` installed and systemd running:

```bash
sudo ./scripts/setup-linux.sh
sudo systemctl status campushelp-api.service
curl --fail http://127.0.0.1:18081/healthz
```

The script creates a locked service account, an operator group, restricted file ownership/modes, and a hardened systemd unit. It adds the invoking operator to `campushelp_ops`; a new login is needed for the current shell to inherit the supplementary group.

## Kubernetes

Build the image and make it available to the selected cluster before applying the manifests. For a local kind cluster:

```bash
kind create cluster --name campushelp-cat1
docker build -t campushelp:cat1 .
kind load docker-image campushelp:cat1 --name campushelp-cat1
kubectl apply -f kubernetes/namespace.yaml
kubectl apply -f kubernetes/configmap.yaml -f kubernetes/deployment.yaml -f kubernetes/service.yaml
kubectl -n campushelp rollout status deployment/campushelp-api
kubectl -n campushelp port-forward service/campushelp-api 18082:80
```

In another terminal, check `http://127.0.0.1:18082/healthz`. Scale with `kubectl -n campushelp scale deployment/campushelp-api --replicas=3`.

## Network checks

```bash
./scripts/network-check.sh http://127.0.0.1:18080
node scripts/performance-check.js
```

The report records the commands and outputs actually observed in this development environment. WSL addresses are dynamic and must not be copied as fixed production settings.
