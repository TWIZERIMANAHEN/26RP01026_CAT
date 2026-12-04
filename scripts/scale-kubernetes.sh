#!/usr/bin/env bash
set -euo pipefail

replicas="${1:-3}"

if [[ ! "$replicas" =~ ^[1-9][0-9]*$ ]]; then
  printf 'Replica count must be a positive integer.\n' >&2
  exit 1
fi

kubectl --namespace campushelp scale deployment/campushelp-api --replicas="$replicas"
kubectl --namespace campushelp rollout status deployment/campushelp-api --timeout=120s
kubectl --namespace campushelp get deployment/campushelp-api -o wide
kubectl --namespace campushelp get pods --selector app.kubernetes.io/name=campushelp-api -o wide
