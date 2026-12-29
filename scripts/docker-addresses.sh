#!/bin/sh
# Puts the addresses set in .env into the copy of Scribecue being built, so running your
# own relay needs no changes to files git tracks. The Dockerfile runs it. With nothing set,
# it changes nothing.
# Usage: scripts/docker-addresses.sh <app folder> <nginx.conf>
# It reads SCRIBECUE_RELAY, SCRIBECUE_WEB_APP, SCRIBECUE_GOOGLE_CLIENT_ID and
# SCRIBECUE_GOOGLE_API_KEY. relay/deploy.mjs reads the same settings for the relay.
set -eu
app=$1
nginx=$2
config=$app/js/config.js
relay=${SCRIBECUE_RELAY:-}
web=${SCRIBECUE_WEB_APP:-}
client=${SCRIBECUE_GOOGLE_CLIENT_ID:-}
key=${SCRIBECUE_GOOGLE_API_KEY:-}

fail() { echo "In .env: $*" >&2; exit 1; }
matches() { printf '%s' "$1" | grep -Eqx "$2"; }
host='[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]+)?'
# The values end up in code, so only the characters they need are let through.
[ "$(printf '%s' "$relay$web$client$key" | wc -l)" -eq 0 ] || fail 'a setting has more than one line'
relay=${relay%/}
[ -z "$relay" ] || matches "$relay" "wss://$host" || fail 'SCRIBECUE_RELAY should look like wss://share.example.com'
[ -z "$web" ] || web=${web%/}/
[ -z "$web" ] || matches "$web" "https://$host/([A-Za-z0-9._~-]+/)*" || fail 'SCRIBECUE_WEB_APP should look like https://scribecue.example.com/'
[ -z "$client" ] || matches "$client" '[A-Za-z0-9._-]+' || fail 'SCRIBECUE_GOOGLE_CLIENT_ID has a character it should not'
[ -z "$key" ] || matches "$key" '[A-Za-z0-9_-]+' || fail 'SCRIBECUE_GOOGLE_API_KEY has a character it should not'

current() { sed -n "s/^export const $1 = '\\([^']*\\)';.*/\\1/p" "$config"; }
# Written back with cat, which keeps the file's owner and permissions.
edit() { t=$(mktemp); sed "$1" "$2" > "$t"; cat "$t" > "$2"; rm -f "$t"; }
set_to() {
  edit "s|^export const $1 = '[^']*';|export const $1 = '$2';|" "$config"
  [ "$(current "$1")" = "$2" ] || fail "couldn't set $1 in config.js"
}
# Swaps one host for another in a file, and checks it's there.
swap() {
  edit "s|//$(printf '%s' "$1" | sed 's/\./\\./g')|//$2|g" "$3"
  grep -qF "//$2" "$3" || fail "couldn't put $2 in $3"
}

if [ -n "$relay" ]; then
  old=$(current RELAY); old=${old#wss://}
  # The security policy, on the page and from nginx.
  swap "$old" "${relay#wss://}" "$app/index.html"
  swap "$old" "${relay#wss://}" "$nginx"
  set_to RELAY "$relay"
  # The usual web version and Google sign-in belong to the usual relay. With another, they
  # stay off unless they're set too.
  set_to WEB_APP "$web"
  set_to GOOGLE_CLIENT_ID "$client"
  set_to GOOGLE_API_KEY "$key"
  echo "Sharing through $relay"
else
  [ -z "$web$client$key" ] || fail 'the other addresses need SCRIBECUE_RELAY too'
fi
