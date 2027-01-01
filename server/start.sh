#!/bin/sh
set -eu
node /srv/board/menfess.mjs &
api=$!
nginx -g 'daemon off;' &
web=$!
trap 'kill "$api" "$web" 2>/dev/null || true; wait' EXIT
trap 'exit 0' INT TERM
wait -n
exit 1
