#!/usr/bin/env bash
set -euo pipefail

url="${1:-http://127.0.0.1:18080}"
host="${url#*://}"
host="${host%%/*}"
host="${host%%:*}"
port="${url##*:}"
port="${port%%/*}"

if [[ "$port" == "$url" || -z "$port" ]]; then
  port=80
fi

printf 'User: %s\n' "$(id -un)"
printf 'Hostname: %s\n' "$(hostname)"
printf 'IPv4 addresses:\n'
ip -brief -4 address
printf 'Routes:\n'
ip route
printf 'DNS lookup (example.com):\n'
getent ahostsv4 example.com | sed -n '1,2p'
printf 'TCP check: %s:%s\n' "$host" "$port"
timeout 3 bash -c ">/dev/tcp/$host/$port"
printf 'TCP connection: succeeded\n'
printf 'HTTP health check: %s/healthz\n' "${url%/}"
curl --fail --silent --show-error --include "${url%/}/healthz"
