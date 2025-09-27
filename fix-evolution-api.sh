#!/bin/bash

# Evolution API QR Code Fix Script
# This script updates the CONFIG_SESSION_PHONE_VERSION to fix QR code generation issues

set -e

echo "🔧 Evolution API QR Code Fix Script"
echo "=================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker and try again."
    exit 1
fi

print_status "Docker is running ✓"

# Find Evolution API container
CONTAINER_ID=$(docker ps -q -f "name=evolution" 2>/dev/null || docker ps -q -f "ancestor=atendai/evolution-api" 2>/dev/null | head -1)

if [ -z "$CONTAINER_ID" ]; then
    print_warning "No running Evolution API container found."
    print_status "Searching for stopped containers..."
    CONTAINER_ID=$(docker ps -aq -f "name=evolution" 2>/dev/null || docker ps -aq -f "ancestor=atendai/evolution-api" 2>/dev/null | head -1)
    
    if [ -z "$CONTAINER_ID" ]; then
        print_error "No Evolution API container found. Please ensure it's installed."
        exit 1
    fi
fi

CONTAINER_NAME=$(docker inspect --format='{{.Name}}' $CONTAINER_ID | sed 's/\///')
print_status "Found Evolution API container: $CONTAINER_NAME"

# Get current image
IMAGE=$(docker inspect --format='{{.Config.Image}}' $CONTAINER_ID)
print_status "Current image: $IMAGE"

# Stop the container
print_status "Stopping container $CONTAINER_NAME..."
docker stop $CONTAINER_ID > /dev/null

# Get existing environment variables
ENV_VARS=$(docker inspect --format='{{range .Config.Env}}{{println .}}{{end}}' $CONTAINER_ID | grep -v '^$' | sort)

# Check if CONFIG_SESSION_PHONE_VERSION exists and update it
NEW_ENV_VARS=""
VERSION_FOUND=false

while IFS= read -r env_var; do
    if [[ $env_var == CONFIG_SESSION_PHONE_VERSION=* ]]; then
        NEW_ENV_VARS="$NEW_ENV_VARS -e CONFIG_SESSION_PHONE_VERSION=2.3000.1023204200"
        VERSION_FOUND=true
        print_status "Updated CONFIG_SESSION_PHONE_VERSION to 2.3000.1023204200"
    else
        NEW_ENV_VARS="$NEW_ENV_VARS -e $env_var"
    fi
done <<< "$ENV_VARS"

# Add the variable if it doesn't exist
if [ "$VERSION_FOUND" = false ]; then
    NEW_ENV_VARS="$NEW_ENV_VARS -e CONFIG_SESSION_PHONE_VERSION=2.3000.1023204200"
    print_status "Added CONFIG_SESSION_PHONE_VERSION=2.3000.1023204200"
fi

# Get port mappings
PORT_MAPPINGS=$(docker inspect --format='{{range $p, $conf := .NetworkSettings.Ports}}{{if $conf}}-p {{(index $conf 0).HostPort}}:{{$p}} {{end}}{{end}}' $CONTAINER_ID)

# Get volume mappings
VOLUME_MAPPINGS=$(docker inspect --format='{{range .Mounts}}-v {{.Source}}:{{.Destination}} {{end}}' $CONTAINER_ID)

# Remove old container
print_status "Removing old container..."
docker rm $CONTAINER_ID > /dev/null

# Start new container with updated environment
print_status "Starting new container with updated configuration..."
eval "docker run -d --name $CONTAINER_NAME $PORT_MAPPINGS $VOLUME_MAPPINGS $NEW_ENV_VARS --restart unless-stopped $IMAGE"

# Wait for container to start
sleep 5

# Check if container is running
if docker ps | grep -q $CONTAINER_NAME; then
    print_status "✅ Evolution API container started successfully!"
    print_status "🔗 Access your manager at: http://localhost:8088/manager"
    echo ""
    print_status "Next steps:"
    echo "1. Wait 30 seconds for full initialization"
    echo "2. Go to your instance dashboard"
    echo "3. Click 'Get QR Code' - it should now display properly"
    echo "4. Scan the QR code with WhatsApp"
else
    print_error "Failed to start container. Check docker logs:"
    docker logs $CONTAINER_NAME
    exit 1
fi

print_status "Fix applied successfully! 🎉"
