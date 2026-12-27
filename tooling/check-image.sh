#!/usr/bin/env bash
# Runs the image the way production should: read-only, no capabilities, no extra files.
set -euo pipefail
export MSYS_NO_PATHCONV=1 # Git Bash on Windows rewrites /paths otherwise

image=${1:?usage: tooling/check-image.sh <image> [web|dashboard]}
app=${2:-web}
case $app in
  web) path=/ expected=200 ;;
  dashboard) path=/dashboard/not-a-page expected=404 ;; # needs no sign-in
  *) echo "unknown app: $app" >&2 && exit 2 ;;
esac
fail() {
  echo "FAIL: $1" >&2
  docker logs "$id" >&2 || true
  exit 1
}

cd "$(dirname "$0")/.."
id=$(docker run -d --read-only --cap-drop ALL -p 127.0.0.1::3000 \
  --env-file apps/web/.env.example -e WEB_ORIGIN=http://localhost:3000 \
  "$image")
trap 'docker rm -f "$id" >/dev/null' EXIT

for _ in $(seq 40); do
  health=$(docker inspect "$id" --format '{{.State.Health.Status}}')
  [ "$health" = starting ] || break
  sleep 1
done
[ "$health" = healthy ] || fail "health is $health"

url="http://$(docker port "$id" 3000/tcp)"
page=$(curl -sS -w "%{http_code}" "$url$path") || fail "no page"
[ "${page: -3}" = "$expected" ] || fail "$path answers ${page: -3}, not $expected"
assets=$(grep -oE '(/dashboard)?/assets/[^"]+[.](css|js)' <<<"$page" | sort -u || true)
grep -q '[.]css$' <<<"$assets" || fail "the page links no stylesheet"
for asset in $assets; do
  curl -fsS "$url$asset" | wc -c >/dev/null || fail "the page links a missing file: $asset"
done
[ "$(docker exec "$id" id -u)" = 1000 ] || fail "wrong user"

extra=$(docker exec "$id" find / -xdev \( -name '.env*' -o -name '*.tsx' -o -path /repo -o -path /pnpm \) -not -path '/proc/*' 2>/dev/null || true)
[ -z "$extra" ] || fail "extra files: $extra"

docker stop "$id" >/dev/null
code=$(docker inspect "$id" --format '{{.State.ExitCode}}')
[ "$code" = 0 ] || fail "exit code $code"
echo "OK: $image"
