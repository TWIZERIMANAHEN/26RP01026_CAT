#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

kubectl apply -f "$project_root/kubernetes/namespace.yaml"
kubectl apply -f "$project_root/kubernetes/configmap.yaml"
kubectl apply -f "$project_root/kubernetes/deployment.yaml"
kubectl apply -f "$project_root/kubernetes/service.yaml"
kubectl --namespace campushelp rollout status deployment/campushelp-api --timeout=120s
kubectl --namespace campushelp get deployments,pods,services,configmaps -o wide
kubectl --namespace campushelp get endpointslices.discovery.k8s.io -l kubernetes.io/service-name=campushelp-api -o wide
