#!/usr/bin/env bash
set -euo pipefail

# Deploy staged server files to /opt/cloudmusic/server.
# Usage: sudo bash <staged-server-dir>/scripts/deploy-server.sh <staged-server-dir>
#
# The staged directory needs src/, dist/, scripts/, test/, package.json and
# package-lock.json. Everything is installed and tested there before the live
# server changes. A failed restart restores the previous version.

STAGED_DIR="${1:-}"
TARGET_DIR="/opt/cloudmusic/server"
BACKUP_ROOT="/opt/cloudmusic/backups"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR="${BACKUP_ROOT}/server-deploy-${TIMESTAMP}"

for item in src dist scripts test package.json package-lock.json; do
  if [[ -z "${STAGED_DIR}" || ! -e "${STAGED_DIR}/${item}" ]]; then
    echo "Usage: sudo bash $0 <staged-server-dir> (missing: ${item})" >&2
    exit 1
  fi
done
if [[ ! -d "${TARGET_DIR}" ]]; then
  echo "Target server directory not found: ${TARGET_DIR}" >&2
  exit 1
fi

echo "[1/5] Checking the staged build..."
(cd "${STAGED_DIR}" && node scripts/build.js --check && node scripts/check.js)

echo "[2/5] Installing dependencies and running tests in staging..."
(cd "${STAGED_DIR}" && npm ci --omit=dev --no-audit --no-fund && node --test --test-timeout=60000 test/*.test.js)

echo "[3/5] Backing up the current server to ${BACKUP_DIR}..."
mkdir -p "${BACKUP_DIR}"
for item in src dist node_modules package.json package-lock.json; do
  if [[ -e "${TARGET_DIR}/${item}" ]]; then cp -a "${TARGET_DIR}/${item}" "${BACKUP_DIR}/${item}"; fi
done

restore() {
  echo "Deploy failed. Restoring ${BACKUP_DIR}..." >&2
  for item in src dist node_modules; do
    rsync -a --delete "${BACKUP_DIR}/${item}/" "${TARGET_DIR}/${item}/"
  done
  for item in package.json package-lock.json; do
    if [[ -e "${BACKUP_DIR}/${item}" ]]; then cp -a "${BACKUP_DIR}/${item}" "${TARGET_DIR}/${item}"; fi
  done
  systemctl restart cloudmusic
}
trap restore ERR

echo "[4/5] Syncing files..."
rsync -a --delete "${STAGED_DIR}/src/" "${TARGET_DIR}/src/"
rsync -a --delete "${STAGED_DIR}/dist/" "${TARGET_DIR}/dist/"
rsync -a --delete "${STAGED_DIR}/node_modules/" "${TARGET_DIR}/node_modules/"
cp "${STAGED_DIR}/package.json" "${STAGED_DIR}/package-lock.json" "${TARGET_DIR}/"
chown -R ubuntu:ubuntu "${TARGET_DIR}/src"
chown -R cloudmusic:cloudmusic "${TARGET_DIR}/dist"

echo "[5/5] Restarting cloudmusic and verifying services..."
systemctl restart cloudmusic
sleep 5
systemctl is-active --quiet cloudmusic
systemctl is-active --quiet nginx
# An unauthenticated request proves the API is answering, not only that systemd started it.
test "$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 http://127.0.0.1:3000/api/auth/verify)" = "401"

trap - ERR
echo "Deploy complete. Backup saved at: ${BACKUP_DIR}"
