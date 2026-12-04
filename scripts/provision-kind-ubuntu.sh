#!/usr/bin/env bash
set -euo pipefail

kind_version="v0.33.0"
kubectl_version="v1.36.1"
kind_sha256="aee6151561422756b764a4ae28e7f44cda5af5a9eead3cc9985112b1de8d8e0d"
bin_dir="${HOME}/.local/bin"
temporary_dir="$(mktemp -d)"
trap 'rm -rf -- "$temporary_dir"' EXIT

install -d "$bin_dir"

kind_url="https://github.com/kubernetes-sigs/kind/releases/download/${kind_version}/kind-linux-amd64"
curl --fail --location --silent --show-error "$kind_url" --output "$temporary_dir/kind"
printf '%s  %s\n' "$kind_sha256" "$temporary_dir/kind" | sha256sum --check --status
install -m 0755 "$temporary_dir/kind" "$bin_dir/kind"

kubectl_url="https://dl.k8s.io/release/${kubectl_version}/bin/linux/amd64/kubectl"
curl --fail --location --silent --show-error "$kubectl_url" --output "$temporary_dir/kubectl"
curl --fail --location --silent --show-error "${kubectl_url}.sha256" --output "$temporary_dir/kubectl.sha256"
printf '%s  %s\n' "$(cat "$temporary_dir/kubectl.sha256")" "$temporary_dir/kubectl" | sha256sum --check --status
install -m 0755 "$temporary_dir/kubectl" "$bin_dir/kubectl"

printf 'kind version: %s\n' "$kind_version"
printf 'kubectl version: %s\n' "$kubectl_version"
printf 'Installed verified tools in %s\n' "$bin_dir"
printf 'Add %s to PATH before running these commands.\n' "$bin_dir"
