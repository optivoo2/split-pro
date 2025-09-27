#!/bin/bash

# SplitPro Database Backup Script
# Creates a compressed PostgreSQL dump with timestamp

set -e

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="splitpro_backup_${TIMESTAMP}.sql.gz"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo "🗄️  Starting SplitPro database backup..."
echo "📅 Timestamp: $TIMESTAMP"
echo "📂 Backup directory: $BACKUP_DIR"

# Extract database connection details from DATABASE_URL
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL environment variable is required"
    exit 1
fi

# Create backup
echo "📦 Creating database backup..."
pg_dump "$DATABASE_URL" | gzip > "$BACKUP_DIR/$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "✅ Backup created successfully: $BACKUP_FILE"
    
    # Get backup file size
    BACKUP_SIZE=$(du -h "$BACKUP_DIR/$BACKUP_FILE" | cut -f1)
    echo "📊 Backup size: $BACKUP_SIZE"
else
    echo "❌ Backup failed"
    exit 1
fi

# Clean up old backups
echo "🧹 Cleaning up backups older than $BACKUP_RETENTION_DAYS days..."
find "$BACKUP_DIR" -name "splitpro_backup_*.sql.gz" -mtime +$BACKUP_RETENTION_DAYS -delete

echo "✅ Backup process completed"

# List current backups
echo "📋 Current backups:"
ls -lh "$BACKUP_DIR"/splitpro_backup_*.sql.gz 2>/dev/null || echo "No backups found"

