# AWS Production Deployment Guide: ObserveX Observability Cloud

This document outlines the architecture and step-by-step instructions for deploying the **ObserveX Observability Cloud** platform on Amazon Web Services (AWS) using production-grade best practices.

---

## 1. Architecture Overview

To achieve scalability, security, and high availability, the platform is deployed using the following architecture:

```mermaid
graph TD
    User([User Browser]) -->|HTTPS:443| Route53[Amazon Route 53]
    Route53 --> ALB[Application Load Balancer]
    subgraph Private VPC
        subgraph Public Subnets
            ALB
        end
        subgraph Private Subnets
            ALB -->|HTTP:3000| ECS[Amazon ECS / AWS Fargate]
            ECS -->|MySQL:3306| RDS[(Amazon RDS MySQL Instance)]
        end
    end
    ECS -.->|Pull Image| ECR[Amazon ECR]
    ECS -.->|Fetch Secrets| SM[AWS Secrets Manager]
    ECS -.->|Ship Logs| CW[Amazon CloudWatch]
```

- **Amazon Route 53**: DNS routing.
- **Application Load Balancer (ALB)**: SSL/TLS termination and traffic routing to the container tasks.
- **AWS Fargate (Amazon ECS)**: Serverless container execution for the Node.js application.
- **Amazon RDS (MySQL)**: Managed MySQL database with Multi-AZ redundancy enabled.
- **Amazon Elastic Container Registry (ECR)**: Private container registry.
- **AWS Secrets Manager**: Storing sensitive parameters (database credentials, session secrets).
- **Amazon CloudWatch**: Centralized log storage and application monitoring.

---

## 2. Step-by-Step Deployment Instructions

### Step 2.1: VPC and Security Groups Setup
Create a VPC (Virtual Private Cloud) with at least 2 Public subnets and 2 Private subnets distributed across different Availability Zones (AZs).

1. **Security Group for ALB (`observex-alb-sg`)**:
   - Inbound: Allow `HTTP (80)` and `HTTPS (443)` from `0.0.0.0/0`.
2. **Security Group for ECS Fargate Tasks (`observex-ecs-sg`)**:
   - Inbound: Allow `TCP (3000)` only from `observex-alb-sg`.
3. **Security Group for RDS MySQL Database (`observex-rds-sg`)**:
   - Inbound: Allow `TCP (3306)` only from `observex-ecs-sg`.

---

### Step 2.2: Set Up Amazon RDS MySQL Instance
1. Navigate to the RDS Console and click **Create database**.
2. Select **Standard create**, engine type **MySQL** (version 8.0.x is recommended).
3. Under Templates, choose **Production** (or Dev/Test depending on requirements).
4. Set DB instance identifier to `observex-production-db`.
5. Enter Master username (`root`) and generate a secure password.
6. Under Connectivity:
   - Place RDS inside the Private Subnets of the VPC.
   - Associate the security group `observex-rds-sg`.
   - Set database name to `observex`.
7. Enable **Multi-AZ deployment** for high availability.
8. Click **Create database**.

---

### Step 2.3: Configure AWS Secrets Manager
Create a secret named `observex/production/env` to securely store environment variables:
- `DB_HOST`: Endpoint of the RDS instance created in Step 2.2.
- `DB_PORT`: `3306`
- `DB_USER`: `observex_app` (or RDS master username)
- `DB_PASSWORD`: Password configured for the user.
- `DB_NAME`: `observex`
- `SESSION_SECRET`: A secure, random 64-character string.
- `NODE_ENV`: `production`

---

### Step 2.4: Build and Push Docker Image to ECR
1. Navigate to the ECR Console and create a private repository named `observex-app`.
2. Execute the deployment script `./scripts/deploy.sh` (or run manual commands):
   ```bash
   # 1. Authenticate Docker with ECR
   aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin <aws_account_id>.dkr.ecr.ap-south-1.amazonaws.com

   # 2. Build the Docker Image
   docker build -t observex-app:latest -f Docker/Dockerfile .

   # 3. Tag the Image
   docker tag observex-app:latest <aws_account_id>.dkr.ecr.ap-south-1.amazonaws.com/observex-app:latest

   # 4. Push the Image
   docker push <aws_account_id>.dkr.ecr.ap-south-1.amazonaws.com/observex-app:latest
   ```

---

### Step 2.5: Create ECS Task Definition and Service
1. Navigate to ECS, go to **Task Definitions**, and click **Create new task definition** with Fargate.
2. **Configure Task**:
   - Name: `observex-task-def`.
   - Task execution role: Select/Create standard `ecsTaskExecutionRole`. Ensure the role has policies to read secrets from AWS Secrets Manager and pull from ECR.
3. **Container Details**:
   - Container Name: `observex-container`.
   - Image URI: `<aws_account_id>.dkr.ecr.ap-south-1.amazonaws.com/observex-app:latest`.
   - Port mappings: Container Port `3000` (TCP).
   - **Environment Variables**: Map the values stored in AWS Secrets Manager directly into the task definition container environment.
4. Go to the ECS Cluster, click **Create Service**:
   - Launch type: **Fargate**.
   - Service name: `observex-service`.
   - Number of tasks: `2` (minimum for high availability).
   - VPC: Select your VPC, select Private subnets.
   - Security Group: Associate `observex-ecs-sg`.
   - **Load Balancing**: Select Application Load Balancer (ALB), configure port `3000` to be balanced via ALB listener port `443` (HTTPS) with target group configured to route requests to port `3000`.

---

### Step 2.6: Initialize the Database (One-time Action)
To seed and initialize the tables for the first time:
1. Connect to the database via an EC2 bastion host or secure VPN, OR
2. Temporarily spin up a temporary ECS task that executes the `sql/observex.sql` script:
   ```bash
   mysql -h <rds_endpoint> -u <username> -p<password> < sql/observex.sql
   ```

---

## 3. Maintenance and Monitoring

- **Uptime Monitoring**: The system settings page (`/settings`) displays the node process uptime.
- **Log Streaming**: Standard out/err logs are streamed to `/aws/ecs/observex-task-def` in CloudWatch Logs.
- **Scalability**: Configure ECS Service Auto Scaling policies based on target tracking (e.g., scale out when average CPU utilization exceeds 70%).
