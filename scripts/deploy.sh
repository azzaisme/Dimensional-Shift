#!/usr/bin/env bash
set -euo pipefail
: "${BUTLER_API_KEY:?Missing ITCH_KEY or BUTLER_API_KEY}"
: "${ITCH_TARGET:?Missing ITCH_URL or ITCH_TARGET}"
: "${GITHUB_SHA:?Missing commit}"
raw=$(printf '%s' "$ITCH_TARGET" | sed -E 's/^[[:space:]]+|[[:space:]]+$//g;s/[?#].*$//;s@/$@@;s@^https?://@@;s@\.itch\.io/@/@')
if [[ ! $raw =~ ^([a-zA-Z0-9_-]+)/([a-zA-Z0-9_-]+)(:([a-zA-Z0-9_-]+))?$ ]]; then
  echo "::error::Expected an itch.io game URL or owner/game[:channel]"
  exit 1
fi
target="${BASH_REMATCH[1]}/${BASH_REMATCH[2]}"
channel="${BASH_REMATCH[4]:-${ITCH_CHANNEL:-html5}}"
[[ $channel =~ ^[a-zA-Z0-9_-]+$ ]] || exit 1
version="git-${GITHUB_SHA:0:12}"
# A retry can find the same release already processed.
confirmed() {
  butler status "$target:$channel" --json | jq -er --arg v "$version" --arg c "$channel" '
    .. | objects | .channels? // empty | .[]
    | select(.name == $c and .pending == null)
    | .head | select(.state == "completed" and .userVersion == $v)
    | "Confirmed itch.io build #\(.id) for \(.userVersion)"'
}
butler push dist "$target:$channel" --userversion "$version"
for attempt in {1..30}; do
  if confirmed; then exit 0; fi
  sleep 10
done
echo "::error::itch.io did not confirm $version within five minutes"
exit 1
