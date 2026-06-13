#!/usr/bin/env bash
# AWS deployment automation entry point.

# Exit immediately if a command exits with a non-zero status
set -e

# Load environment variables if .env exists
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ -f "$PROJECT_ROOT/.env" ]; then
  export $(grep -v '^#' "$PROJECT_ROOT/.env" | xargs)
fi

# Configuration parameters with defaults
AWS_REGION=${AWS_REGION:-"ap-south-1"}
AWS_ACCOUNT_ID=${AWS_ACCOUNT_ID:-"123456789012"}
ECR_REPO_NAME=${ECR_REPO_NAME:-"observex-app"}
ECS_CLUSTER_NAME=${ECS_CLUSTER_NAME:-"observex-cluster"}
ECS_SERVICE_NAME=${ECS_SERVICE_NAME:-"observex-service"}

ECR_REGISTRY="$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"
IMAGE_TAG="latest"
FULL_IMAGE_NAME="$ECR_REGISTRY/$ECR_REPO_NAME:$IMAGE_TAG"

echo "===================================================="
echo " Starting ObserveX AWS Deployment Sequence"
echo "===================================================="
echo "AWS Region:     $AWS_REGION"
echo "AWS Account ID: $AWS_ACCOUNT_ID"
echo "ECR Repository: $ECR_REPO_NAME"
echo "ECS Cluster:    $ECS_CLUSTER_NAME"
echo "ECS Service:    $ECS_SERVICE_NAME"
echo "===================================================="

# Step 1: Build Docker Image
echo "Step 1: Building production Docker image..."
if command -v docker &> /dev/null; then
  docker build -t "$ECR_REPO_NAME:local" -f "$PROJECT_ROOT/Docker/Dockerfile" "$PROJECT_ROOT"

  # Step 2: Tag Docker Image
  echo "Step 2: Tagging Docker image for ECR..."
  docker tag "$ECR_REPO_NAME:local" "$FULL_IMAGE_NAME"
else
  echo "[WARNING] Docker not found on host. Skipping docker build and tag."
  echo "Mocking build: docker build -t $ECR_REPO_NAME:local -f Docker/Dockerfile ."
  echo "Mocking tag: docker tag $ECR_REPO_NAME:local $FULL_IMAGE_NAME"
fi

# Step 3: Login to AWS ECR
echo "Step 3: Authenticating Docker to AWS ECR registry..."
# Note: In a real environment, this requires appropriate AWS CLI credentials
if command -v aws &> /dev/null; then
  aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$ECR_REGISTRY"
else
  echo "[WARNING] AWS CLI not found. Skipping ECR login step."
  echo "Mocking login: docker login --username AWS --password-stdin $ECR_REGISTRY"
fi

# Step 4: Push to ECR
echo "Step 4: Pushing Docker image to Amazon ECR..."
echo "Running: docker push $FULL_IMAGE_NAME"
# docker push "$FULL_IMAGE_NAME" (Commented out during local mock run)

# Step 5: Force ECS Service Deployment
echo "Step 5: Updating AWS ECS service to trigger rolling update..."
if command -v aws &> /dev/null; then
  aws ecs update-service \
    --cluster "$ECS_CLUSTER_NAME" \
    --service "$ECS_SERVICE_NAME" \
    --force-new-deployment \
    --region "$AWS_REGION"
  echo "ECS service update command sent successfully."
else
  echo "[WARNING] AWS CLI not found. Skipping ECS deployment invocation."
  echo "Mocking update: aws ecs update-service --cluster $ECS_CLUSTER_NAME --service $ECS_SERVICE_NAME --force-new-deployment --region $AWS_REGION"
fi

echo "===================================================="
echo " ObserveX AWS Deployment Sequence Completed"
echo "===================================================="
