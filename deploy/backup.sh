#!/bin/sh
# Sauvegarde de la base MELA-31, garde les 14 dernières.
# Cron (deploy) : 30 3 * * * sh /opt/apps/mela-31/deploy/backup.sh >> /opt/backups/mela-31/backup.log 2>&1
set -eu
DIR=/opt/backups/mela-31
mkdir -p "$DIR"
umask 077
FILE="$DIR/mela31-$(date +%Y-%m-%d_%H%M).dump"
docker exec mela-31-db pg_dump -U postgres -Fc mela31 > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"
ls -1t "$DIR"/mela31-*.dump | tail -n +15 | xargs -r rm -f
echo "$(date -Iseconds) OK $FILE"
