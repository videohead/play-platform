#!/bin/sh
# Inject the static auth secret from the environment into the config, then
# exec coturn. Keeps secrets out of the image and the repo.
set -eu
: "${TURN_STATIC_AUTH_SECRET:?TURN_STATIC_AUTH_SECRET must be set}"
sed "s/__TURN_STATIC_AUTH_SECRET__/${TURN_STATIC_AUTH_SECRET}/" \
  /etc/coturn/turnserver.conf.tpl > /tmp/turnserver.conf

if [ -n "${TURN_EXTERNAL_HOST:-}" ]; then
  TURN_EXTERNAL_IP=$(getent ahostsv4 "${TURN_EXTERNAL_HOST}" | awk '{print $1; exit}')
  if [ -z "${TURN_EXTERNAL_IP}" ]; then
    echo "entrypoint: cannot resolve TURN_EXTERNAL_HOST=${TURN_EXTERNAL_HOST}" >&2
    exit 1
  fi
  TURN_RELAY_IP=$(hostname -i | awk '{print $1}')
  set -- "--external-ip=${TURN_EXTERNAL_IP}/${TURN_RELAY_IP}" "$@"
  echo "entrypoint: advertising relay ${TURN_EXTERNAL_IP} for ${TURN_RELAY_IP}"
fi

# The image ships the binary as turnserver (not coturn). This build binds
# loopback-only unless told which address to listen on, so pass
# --listening-ip=0.0.0.0 (compose publishes the port to the host).
# "$@" carries flag-style options (e.g. --log-file=stdout) from CMD.
exec turnserver -c /tmp/turnserver.conf --listening-ip=0.0.0.0 "$@"