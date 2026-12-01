const DEFAULT_EXTENSIVE_POLICIES = [
  // 1. Core Administrative & Job Functions
  {
    id: "pol-admin-access",
    name: "AdministratorAccess",
    arn: "arn:aws:iam::aws:policy/AdministratorAccess",
    description: "Provides full access to AWS services and resources across the platform.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "AdminFullAccess", effect: "Allow", actions: ["*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-power-user",
    name: "PowerUserAccess",
    arn: "arn:aws:iam::aws:policy/PowerUserAccess",
    description: "Provides full access to AWS services and resources, but does not allow management of Users and groups.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [
        { sid: "PowerUserAllServices", effect: "Allow", actions: ["*"], resources: ["*"] },
        { sid: "DenyIamManagement", effect: "Deny", actions: ["iam:*", "organizations:*"], resources: ["*"] }
      ]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-readonly",
    name: "ReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/ReadOnlyAccess",
    description: "Provides read-only access across all sandbox and production cloud resources.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "GlobalReadOnly", effect: "Allow", actions: ["*:Describe*", "*:Get*", "*:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-viewonly",
    name: "ViewOnlyAccess",
    arn: "arn:aws:iam::aws:policy/job-function/ViewOnlyAccess",
    description: "View AWS resources and basic metadata across services without sensitive data access.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "ViewOnly", effect: "Allow", actions: ["*:Describe*", "*:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-security-audit",
    name: "SecurityAudit",
    arn: "arn:aws:iam::aws:policy/SecurityAudit",
    description: "Grants permissions to view security configurations and compliance telemetry for forensics.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [
        { sid: "SecurityAuditRead", effect: "Allow", actions: ["iam:GenerateCredentialReport", "iam:Get*", "iam:List*", "cloudtrail:Get*", "cloudtrail:List*", "config:Get*", "guardduty:Get*"], resources: ["*"] }
      ]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 2. Compute (EC2)
  {
    id: "pol-ec2-full",
    name: "AmazonEC2FullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonEC2FullAccess",
    description: "Provides full access to Amazon EC2 and VPC resources via AWS Management Console and CLI.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "EC2FullAccess", effect: "Allow", actions: ["ec2:*", "vpc:Describe*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-ec2-readonly",
    name: "AmazonEC2ReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonEC2ReadOnlyAccess",
    description: "Provides read-only access to Amazon EC2 virtual machines, AMIs, and security groups.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "EC2ReadOnly", effect: "Allow", actions: ["ec2:Describe*", "ec2:Get*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 3. Storage (S3)
  {
    id: "pol-s3-full",
    name: "AmazonS3FullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonS3FullAccess",
    description: "Provides full access to all buckets and objects via the AWS Management Console.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "S3FullAccess", effect: "Allow", actions: ["s3:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-s3-readonly",
    name: "AmazonS3ReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess",
    description: "Provides read-only access to all storage buckets and objects via AWS Management Console.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "S3ReadOnly", effect: "Allow", actions: ["s3:Get*", "s3:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 4. Networking (VPC)
  {
    id: "pol-vpc-full",
    name: "AmazonVPCFullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonVPCFullAccess",
    description: "Provides full access to Amazon VPC networks, CIDR blocks, subnets, and route tables.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "VPCFullAccess", effect: "Allow", actions: ["vpc:*", "ec2:*Vpc*", "ec2:*Subnet*", "ec2:*SecurityGroup*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-vpc-readonly",
    name: "AmazonVPCReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonVPCReadOnlyAccess",
    description: "Provides read-only access to VPC network topologies, subnets, and security groups.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "VPCReadOnly", effect: "Allow", actions: ["vpc:Describe*", "ec2:DescribeVpcs", "ec2:DescribeSubnets"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 5. Identity & Access Management (IAM)
  {
    id: "pol-iam-full",
    name: "IAMFullAccess",
    arn: "arn:aws:iam::aws:policy/IAMFullAccess",
    description: "Provides full administrative access to IAM users, groups, roles, and policies.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "IAMFullAccess", effect: "Allow", actions: ["iam:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-iam-readonly",
    name: "IAMReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/IAMReadOnlyAccess",
    description: "Provides read-only access to IAM users, groups, roles, and credential configurations.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "IAMReadOnly", effect: "Allow", actions: ["iam:Get*", "iam:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-iam-change-pwd",
    name: "IAMUserChangePassword",
    arn: "arn:aws:iam::aws:policy/IAMUserChangePassword",
    description: "Enables IAM users to rotate and change their own console login password.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "IAMChangePassword", effect: "Allow", actions: ["iam:ChangePassword"], resources: ["arn:aws:iam::*:user/${aws:username}"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 6. Databases (RDS & DynamoDB)
  {
    id: "pol-rds-full",
    name: "AmazonRDSFullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonRDSFullAccess",
    description: "Provides full access to Amazon Relational Database Service (RDS) databases and clusters.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "RDSFull", effect: "Allow", actions: ["rds:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-rds-readonly",
    name: "AmazonRDSReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonRDSReadOnlyAccess",
    description: "Provides read-only access to Amazon RDS database instances and snapshots.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "RDSReadOnly", effect: "Allow", actions: ["rds:Describe*", "rds:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-dynamodb-full",
    name: "AmazonDynamoDBFullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonDynamoDBFullAccess",
    description: "Provides full administrative access to Amazon DynamoDB NoSQL tables and data.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "DynamoDBFull", effect: "Allow", actions: ["dynamodb:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-dynamodb-readonly",
    name: "AmazonDynamoDBReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonDynamoDBReadOnlyAccess",
    description: "Provides read-only access to Amazon DynamoDB tables and indices.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "DynamoDBReadOnly", effect: "Allow", actions: ["dynamodb:Describe*", "dynamodb:Get*", "dynamodb:Query", "dynamodb:Scan"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 7. Serverless (Lambda)
  {
    id: "pol-lambda-full",
    name: "AWSLambda_FullAccess",
    arn: "arn:aws:iam::aws:policy/AWSLambda_FullAccess",
    description: "Provides full access to AWS Lambda functions, layers, and event source configurations.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "LambdaFull", effect: "Allow", actions: ["lambda:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-lambda-basic",
    name: "AWSLambdaBasicExecutionRole",
    arn: "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
    description: "Grants permissions to upload execution logs to Amazon CloudWatch Logs.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "LambdaBasicLogs", effect: "Allow", actions: ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 8. Observability & Logging (CloudWatch & CloudTrail)
  {
    id: "pol-cloudwatch-full",
    name: "CloudWatchFullAccess",
    arn: "arn:aws:iam::aws:policy/CloudWatchFullAccess",
    description: "Provides full access to Amazon CloudWatch alarms, dashboards, and metrics.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "CWFull", effect: "Allow", actions: ["cloudwatch:*", "logs:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cloudwatch-readonly",
    name: "CloudWatchReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/CloudWatchReadOnlyAccess",
    description: "Provides read-only access to CloudWatch alarms and telemetry metrics.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "CWReadOnly", effect: "Allow", actions: ["cloudwatch:Describe*", "cloudwatch:Get*", "cloudwatch:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cloudtrail-full",
    name: "AWSCloudTrail_FullAccess",
    arn: "arn:aws:iam::aws:policy/AWSCloudTrail_FullAccess",
    description: "Provides full administrative access to AWS CloudTrail audit event logs.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "CloudTrailFull", effect: "Allow", actions: ["cloudtrail:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cloudtrail-readonly",
    name: "AWSCloudTrail_ReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AWSCloudTrail_ReadOnlyAccess",
    description: "Provides read-only access to AWS CloudTrail event history and audit trails.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "CloudTrailReadOnly", effect: "Allow", actions: ["cloudtrail:Describe*", "cloudtrail:Get*", "cloudtrail:List*", "cloudtrail:LookupEvents"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 9. Job Function Specialized Policies
  {
    id: "pol-net-admin",
    name: "NetworkAdministrator",
    arn: "arn:aws:iam::aws:policy/job-function/NetworkAdministrator",
    description: "Grants permissions to manage networking components including VPCs, direct connects, and gateways.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "NetAdmin", effect: "Allow", actions: ["ec2:*Vpc*", "ec2:*Subnet*", "ec2:*RouteTable*", "ec2:*InternetGateway*", "vpc:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-db-admin",
    name: "DatabaseAdministrator",
    arn: "arn:aws:iam::aws:policy/job-function/DatabaseAdministrator",
    description: "Grants full permissions to configure, manage, and snapshot all database instances and clusters.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "DbAdmin", effect: "Allow", actions: ["rds:*", "dynamodb:*", "elasticache:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-sys-admin",
    name: "SystemAdministrator",
    arn: "arn:aws:iam::aws:policy/job-function/SystemAdministrator",
    description: "Grants full operational permissions to maintain compute, storage, and operating systems.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SysAdmin", effect: "Allow", actions: ["ec2:*", "s3:*", "cloudwatch:*", "ssm:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-billing",
    name: "Billing",
    arn: "arn:aws:iam::aws:policy/job-function/Billing",
    description: "Grants access to AWS billing, cost allocation tags, and budgets.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "BillingAccess", effect: "Allow", actions: ["aws-portal:ViewBilling", "aws-portal:ViewUsage", "budgets:ViewBudget"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 10. Customer Managed Custom Policies
  {
    id: "pol-cust-ec2-no-terminate",
    name: "CustomEC2OperatorNoTerminate",
    arn: "arn:aws:iam::123456789012:policy/CustomEC2OperatorNoTerminate",
    description: "Customer Policy: Full EC2 instance management with strict limitation forbidding termination.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "CUSTOM",
    document: {
      version: "2012-10-17",
      statement: [
        { sid: "AllowEC2Operations", effect: "Allow", actions: ["ec2:DescribeInstances", "ec2:StartInstances", "ec2:StopInstances", "ec2:RunInstances", "vpc:Describe*"], resources: ["*"] },
        { sid: "DenyEC2TerminateLimitation", effect: "Deny", actions: ["ec2:TerminateInstances"], resources: ["*"] }
      ]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cust-s3-no-delete",
    name: "CustomS3BucketRestrictedNoDelete",
    arn: "arn:aws:iam::123456789012:policy/CustomS3BucketRestrictedNoDelete",
    description: "Customer Policy: Allows reading, listing, and uploading objects but limits deleting storage buckets.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "CUSTOM",
    document: {
      version: "2012-10-17",
      statement: [
        { sid: "AllowS3ReadAndUpload", effect: "Allow", actions: ["s3:ListAllMyBuckets", "s3:ListBucket", "s3:GetObject", "s3:PutObject"], resources: ["*"] },
        { sid: "DenyDeleteBucketLimitation", effect: "Deny", actions: ["s3:DeleteBucket"], resources: ["*"] }
      ]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cust-net-operator",
    name: "CustomNetworkOperatorReadOnly",
    arn: "arn:aws:iam::123456789012:policy/CustomNetworkOperatorReadOnly",
    description: "Customer Policy: Permits VPC topology observation with limitations denying deletion or destruction.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "CUSTOM",
    document: {
      version: "2012-10-17",
      statement: [
        { sid: "AllowVpcObservation", effect: "Allow", actions: ["vpc:Describe*", "ec2:DescribeVpcs", "ec2:DescribeSubnets", "ec2:DescribeSecurityGroups"], resources: ["*"] },
        { sid: "DenyVpcModificationLimitation", effect: "Deny", actions: ["vpc:Delete*", "ec2:DeleteVpc", "ec2:DeleteSubnet"], resources: ["*"] }
      ]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cust-security-audit",
    name: "CustomSecurityAuditorForensics",
    arn: "arn:aws:iam::123456789012:policy/CustomSecurityAuditorForensics",
    description: "Customer Policy: Full forensic surveillance auditing access with read-only inspection.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "CUSTOM",
    document: {
      version: "2012-10-17",
      statement: [
        { sid: "AuditInspection", effect: "Allow", actions: ["iam:List*", "iam:Get*", "cloudtrail:LookupEvents", "cloudwatch:Get*"], resources: ["*"] }
      ]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 11. Messaging, Streaming & Caching
  {
    id: "pol-sqs-full",
    name: "AmazonSQSFullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonSQSFullAccess",
    description: "Provides full access to Amazon Simple Queue Service (SQS) messaging queues.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SQSFull", effect: "Allow", actions: ["sqs:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-sqs-readonly",
    name: "AmazonSQSReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonSQSReadOnlyAccess",
    description: "Provides read-only access to Amazon SQS queues and message counts.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SQSReadOnly", effect: "Allow", actions: ["sqs:GetQueue*", "sqs:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-sns-full",
    name: "AmazonSNSFullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonSNSFullAccess",
    description: "Provides full administrative access to Amazon Simple Notification Service (SNS) topics and subscriptions.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SNSFull", effect: "Allow", actions: ["sns:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-sns-readonly",
    name: "AmazonSNSReadOnlyAccess",
    arn: "arn:aws:iam::aws:policy/AmazonSNSReadOnlyAccess",
    description: "Provides read-only access to Amazon SNS topics and notification endpoints.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SNSReadOnly", effect: "Allow", actions: ["sns:GetTopic*", "sns:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 12. DNS & Edge Distribution
  {
    id: "pol-route53-full",
    name: "AmazonRoute53FullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonRoute53FullAccess",
    description: "Provides full administrative access to Amazon Route 53 DNS zones and health checks.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "Route53Full", effect: "Allow", actions: ["route53:*", "route53domains:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-cloudfront-full",
    name: "CloudFrontFullAccess",
    arn: "arn:aws:iam::aws:policy/CloudFrontFullAccess",
    description: "Provides full administrative access to Amazon CloudFront global edge distributions and origins.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "CloudFrontFull", effect: "Allow", actions: ["cloudfront:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 13. Security, Secrets & Identity Services
  {
    id: "pol-secrets-rw",
    name: "SecretsManagerReadWrite",
    arn: "arn:aws:iam::aws:policy/SecretsManagerReadWrite",
    description: "Provides read and write access to secrets stored in AWS Secrets Manager.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SecretsManagerRW", effect: "Allow", actions: ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret", "secretsmanager:PutSecretValue", "secretsmanager:CreateSecret"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-sec-admin",
    name: "SecurityAdministrator",
    arn: "arn:aws:iam::aws:policy/job-function/SecurityAdministrator",
    description: "Job function policy granting full access to manage security, IAM, KMS, Shield, and GuardDuty.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SecAdmin", effect: "Allow", actions: ["iam:*", "kms:*", "guardduty:*", "securityhub:*", "waf:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 14. Containers & Kubernetes
  {
    id: "pol-ecs-full",
    name: "AmazonECS_FullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonECS_FullAccess",
    description: "Provides administrative access to Amazon Elastic Container Service (ECS) clusters and tasks.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "ECSFull", effect: "Allow", actions: ["ecs:*", "ecr:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-eks-cluster",
    name: "AmazonEKSClusterPolicy",
    arn: "arn:aws:iam::aws:policy/AmazonEKSClusterPolicy",
    description: "Allows Amazon Elastic Kubernetes Service (EKS) to manage clusters on your behalf.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "EKSCluster", effect: "Allow", actions: ["eks:*", "ec2:Describe*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  // 15. Analytics, Big Data & Developer Tools
  {
    id: "pol-athena-full",
    name: "AmazonAthenaFullAccess",
    arn: "arn:aws:iam::aws:policy/AmazonAthenaFullAccess",
    description: "Provides full administrative access to Amazon Athena interactive SQL queries and data catalogs.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "AthenaFull", effect: "Allow", actions: ["athena:*", "glue:Get*", "glue:List*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-data-scientist",
    name: "DataScientist",
    arn: "arn:aws:iam::aws:policy/job-function/DataScientist",
    description: "Grants access to run data exploration, Athena queries, SageMaker, and read S3 data sets.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "DataScientistRole", effect: "Allow", actions: ["athena:*", "s3:GetObject", "s3:ListBucket", "sagemaker:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "pol-support-user",
    name: "SupportUser",
    arn: "arn:aws:iam::aws:policy/job-function/SupportUser",
    description: "Grants permissions to view operational telemetry and contact AWS Support center.",
    provider: "aws",
    sandboxId: "sbx-default",
    policyType: "MANAGED",
    document: {
      version: "2012-10-17",
      statement: [{ sid: "SupportUserAccess", effect: "Allow", actions: ["support:*", "trustedadvisor:*"], resources: ["*"] }]
    },
    createdAt: "2026-01-01T00:00:00.000Z"
  }
];
const DEFAULT_IAM_GROUPS = [
  {
    id: "grp-admins",
    groupName: "Administrators",
    arn: "arn:aws:iam::516209541825:group/Administrators",
    provider: "aws",
    sandboxId: "sbx-default",
    attachedPolicies: ["AdministratorAccess"],
    userMembers: ["admin-kim", "super-admin-iam"],
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "grp-developers",
    groupName: "Developers",
    arn: "arn:aws:iam::516209541825:group/Developers",
    provider: "aws",
    sandboxId: "sbx-default",
    attachedPolicies: ["AmazonEC2FullAccess", "AmazonS3FullAccess", "AmazonVPCFullAccess"],
    userMembers: ["dev-user", "alex-chen"],
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "grp-security",
    groupName: "SecurityAuditors",
    arn: "arn:aws:iam::516209541825:group/SecurityAuditors",
    provider: "aws",
    sandboxId: "sbx-default",
    attachedPolicies: ["SecurityAudit", "ReadOnlyAccess", "AWSCloudTrail_ReadOnlyAccess"],
    userMembers: ["auditor-sec"],
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "grp-db-admins",
    groupName: "DatabaseAdministrators",
    arn: "arn:aws:iam::516209541825:group/DatabaseAdministrators",
    provider: "aws",
    sandboxId: "sbx-default",
    attachedPolicies: ["AmazonRDSFullAccess", "AmazonDynamoDBFullAccess", "DatabaseAdministrator"],
    userMembers: ["db-lead"],
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "grp-net-engineers",
    groupName: "NetworkEngineers",
    arn: "arn:aws:iam::516209541825:group/NetworkEngineers",
    provider: "aws",
    sandboxId: "sbx-default",
    attachedPolicies: ["AmazonVPCFullAccess", "NetworkAdministrator"],
    userMembers: ["net-eng"],
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "grp-view-only",
    groupName: "ReadOnlyUsers",
    arn: "arn:aws:iam::516209541825:group/ReadOnlyUsers",
    provider: "aws",
    sandboxId: "sbx-default",
    attachedPolicies: ["ReadOnlyAccess", "ViewOnlyAccess"],
    userMembers: ["kim", "trainee-user"],
    createdAt: "2026-01-01T00:00:00.000Z"
  }
];
const DEFAULT_PRESEEDED_IAM_USERS = [
  {
    id: "usr-kim",
    username: "kim",
    password: null,
    provider: "aws",
    sandboxId: "sbx-default",
    accessKeyId: "AKIA516209541825KIM1",
    secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    accessKeyCreatedAt: "October 09, 2026, 12:47 (UTC+05:30)",
    accessKeyLastUsed: "October 09, 2026, 12:47 (UTC+05:30)",
    accessKeyStatus: "Active",
    attachedPolicies: ["AmazonS3ReadOnlyAccess", "AmazonEC2ReadOnlyAccess"],
    groups: ["ReadOnlyUsers"],
    arn: "arn:aws:iam::516209541825:user/kim",
    hasConsoleAccess: false,
    lastLogin: null,
    createdAt: "October 09, 2026, 12:47 (UTC+05:30)"
  }
];
export {
  DEFAULT_EXTENSIVE_POLICIES,
  DEFAULT_IAM_GROUPS,
  DEFAULT_PRESEEDED_IAM_USERS
};
