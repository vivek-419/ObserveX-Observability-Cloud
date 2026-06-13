#!/usr/bin/env bash
# Application and MySQL backup automation entry point.

# Exit immediately if a command exits with a non-zero status
set -e

# Determine the absolute directory of this script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Load environment variables if .env exists
if [ -f "$PROJECT_ROOT/.env" ]; then
  echo "Loading environment configuration from $PROJECT_ROOT/.env..."
  # Export variables while ignoring comments
  export $(grep -v '^#' "$PROJECT_ROOT/.env" | xargs)
else
  echo "Warning: .env file not found. Falling back to system environment variables."
fi

# Set default MySQL connection details if not set in environment
DB_HOST=${DB_HOST:-"localhost"}
DB_PORT=${DB_PORT:-"3306"}
DB_USER=${DB_USER:-"observex_app"}
DB_PASSWORD=${DB_PASSWORD:-"ObserveX_DB_123!"}
DB_NAME=${DB_NAME:-"observex"}

# Define backup directories
BACKUP_DIR="$PROJECT_ROOT/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/db_backup_$TIMESTAMP.sql"
ARCHIVE_FILE="$BACKUP_FILE.tar.gz"

echo "Starting ObserveX backup sequence..."
mkdir -p "$BACKUP_DIR"

# Perform MySQL database dump
echo "Exporting database '$DB_NAME' from host '$DB_HOST:$DB_PORT'..."
MYSQL_PWD="$DB_PASSWORD" mysqldump --no-tablespaces -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$DB_NAME" > "$BACKUP_FILE"

# Compress the backup file
echo "Compressing SQL dump into archive..."
tar -czf "$ARCHIVE_FILE" -C "$BACKUP_DIR" "$(basename "$BACKUP_FILE")"
rm "$BACKUP_FILE"

echo "Backup created successfully: $ARCHIVE_FILE"

# Prune backups older than 7 days
echo "Pruning backups older than 7 days..."
find "$BACKUP_DIR" -name "db_backup_*.tar.gz" -type f -mtime +7 -exec rm -f {} \;
echo "Pruning complete."

echo "ObserveX backup sequence finished."
