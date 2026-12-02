#!/usr/bin/env sh
# Nightly backup on the VPS (cron: 15 3 * * * /opt/vinta/scripts/backup.sh >> /opt/vinta/backup.log 2>&1)
# 1. Online SQLite copy through the backup API inside the running container (no downtime).
# 2. Tarball of uploads next to it.
# 3. Optional off-site copy: set BACKUP_RCLONE_REMOTE (e.g. "b2:vinta-backups") in the shell env.
set -eu

APP_DIR="${APP_DIR:-/opt/vinta}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
cd "$APP_DIR"

# Users outside the docker group (e.g. ubuntu on the OCI VM) go through passwordless sudo.
DOCKER="docker"
if ! docker info >/dev/null 2>&1; then DOCKER="sudo -n docker"; fi

$DOCKER compose exec -T -e BACKUP_KEEP_DAYS="$KEEP_DAYS" app node dist-scripts/backup-db.cjs

STAMP="$(date -u +%Y-%m-%d_%H-%M-%S)"
# Runs inside the container: ./data belongs to the container user (uid 1000), not the SSH user.
$DOCKER compose exec -T app sh -c "
  cd /app/data &&
  mkdir -p backups &&
  if [ -d uploads ]; then tar -czf backups/uploads-$STAMP.tar.gz uploads; fi &&
  find backups -name 'uploads-*.tar.gz' -mtime +$KEEP_DAYS -delete
"

if [ -n "${BACKUP_RCLONE_REMOTE:-}" ]; then
  rclone copy data/backups "$BACKUP_RCLONE_REMOTE" --max-age 25h
fi

echo "backup ok $STAMP"
