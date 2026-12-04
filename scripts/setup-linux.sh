#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
app_root="${1:-/opt/campushelp-cat1-26rp01026}"
service_user="campushelp_svc"
service_group="campushelp_ops"
operator="${CAMPUSHELP_OPERATOR:-${SUDO_USER:-$(id -un)}}"

if [[ "${EUID}" -ne 0 ]]; then
  printf 'Run with sudo: sudo %s [optional-app-root]\n' "$0" >&2
  exit 1
fi

if ! getent group "$service_group" >/dev/null; then
  groupadd --system "$service_group"
fi

if ! id -u "$service_user" >/dev/null 2>&1; then
  useradd --system --gid "$service_group" --home-dir /nonexistent --shell /usr/sbin/nologin "$service_user"
fi

if [[ "$operator" != "$service_user" ]]; then
  usermod --append --groups "$service_group" "$operator"
fi

install -d -o "$service_user" -g "$service_group" -m 0750 "$app_root" "$app_root/app"
install -o "$service_user" -g "$service_group" -m 0640 "$project_root/app/server.js" "$app_root/app/server.js"
install -o root -g root -m 0644 "$project_root/systemd/campushelp-api.service" /etc/systemd/system/campushelp-api.service

systemctl daemon-reload
systemctl reset-failed campushelp-api.service
systemctl enable campushelp-api.service
systemctl restart campushelp-api.service

printf 'Provisioned %s:%s at %s\n' "$service_user" "$service_group" "$app_root"
id "$service_user"
id "$operator"
stat -c '%A %U:%G %n' "$app_root" "$app_root/app" "$app_root/app/server.js"
systemctl --no-pager --full status campushelp-api.service
