/**
 * AWS Certified Solutions Architect – Associate (SAA-C03) practice questions.
 *
 * Original scenario-based questions written in the style of the real exam.
 * They are not copied from the real exam (covered by the AWS Certification NDA).
 *
 * Schema: see js/questions/clf-c02.js
 */
window.QUESTION_BANK = window.QUESTION_BANK || {};
window.QUESTION_BANK['SAA-C03'] = [
  // ───────────── Domain 1: Design Secure Architectures ─────────────
  {
    id: 'saa-001',
    domain: 1,
    question:
      'An application runs on Amazon EC2 instances in private subnets. The instances must upload files to an Amazon S3 bucket in the same Region. Company policy says this traffic must not traverse the internet. The solution must be cost-effective. What should a solutions architect do?',
    options: [
      'Deploy a NAT gateway in a public subnet and route S3 traffic through it',
      'Create a gateway VPC endpoint for Amazon S3 and add it to the private subnets\' route tables',
      'Attach an internet gateway and use S3 Transfer Acceleration',
      'Set up an AWS Site-to-Site VPN connection to Amazon S3',
    ],
    answer: [1],
    explanation:
      'A gateway VPC endpoint for S3 keeps traffic on the AWS network and has no hourly or data processing charge. A NAT gateway sends traffic to S3\'s public endpoints and adds per-GB processing costs. Site-to-Site VPN connects on-premises networks, not S3.',
  },
  {
    id: 'saa-002',
    domain: 1,
    question:
      'A company stores confidential reports in an Amazon S3 bucket. It wants to share individual reports with external partners for 24 hours without making the bucket public and without creating IAM users for the partners. Which solution meets these requirements?',
    options: [
      'Enable S3 static website hosting on the bucket',
      'Generate presigned URLs that expire after 24 hours',
      'Add a bucket policy that allows access from any principal',
      'Turn off S3 Block Public Access for the specific objects',
    ],
    answer: [1],
    explanation:
      'A presigned URL grants time-limited access to a specific object using the permissions of the identity that created it. Presigned URLs created with IAM user credentials can be valid for up to 7 days. Note that URLs signed with temporary role credentials expire when those credentials expire. The other options make content public.',
  },
  {
    id: 'saa-003',
    domain: 1,
    question:
      'A company uses AWS Organizations. The security team must make sure that no account in the organization, including account administrators, can disable AWS CloudTrail. What should a solutions architect do?',
    options: [
      'Create an IAM policy in each account that denies cloudtrail:StopLogging',
      'Attach a service control policy (SCP) to the root of the organization that denies cloudtrail:StopLogging and cloudtrail:DeleteTrail',
      'Enable AWS Config rules to detect when CloudTrail is stopped',
      'Use Amazon GuardDuty to block CloudTrail changes',
    ],
    answer: [1],
    explanation:
      'SCPs set the maximum permissions for every IAM user and role in member accounts, including administrators, and those principals cannot override them. Per-account IAM policies can be changed by local administrators. AWS Config and GuardDuty detect changes but do not prevent them. (SCPs do not affect the management account itself.)',
  },
  {
    id: 'saa-004',
    domain: 1,
    question:
      'A web application uses an Application Load Balancer (ALB) in front of EC2 instances. The instances must accept traffic only from the ALB. What is the MOST secure way to configure this?',
    options: [
      'In the instances\' security group, allow inbound traffic from the ALB\'s security group',
      'In the instances\' security group, allow inbound traffic from 0.0.0.0/0 on port 80',
      'Add a network ACL rule that allows traffic from the ALB\'s current IP addresses',
      'Place the instances in a public subnet and assign Elastic IP addresses',
    ],
    answer: [0],
    explanation:
      'Security groups can reference other security groups as a source. Allowing traffic only from the ALB\'s security group automatically covers every ALB node, even when the ALB\'s IP addresses change. ALB IP addresses are not static, so IP-based NACL rules are fragile.',
  },
  {
    id: 'saa-005',
    domain: 1,
    question:
      'A company must encrypt data at rest in Amazon S3. The security team needs to control key rotation, audit every use of the key in AWS CloudTrail, and be able to disable the key immediately. Which encryption option should a solutions architect choose?',
    options: [
      'Server-side encryption with Amazon S3 managed keys (SSE-S3)',
      'Server-side encryption with AWS KMS customer managed keys (SSE-KMS)',
      'Client-side encryption with a key stored in the application configuration file',
      'No configuration, because S3 encrypts data by default',
    ],
    answer: [1],
    explanation:
      'With SSE-KMS and a customer managed key, you control the key policy, rotation, and enable or disable state, and every use of the key is logged in CloudTrail. SSE-S3 keys are fully managed by AWS, so you cannot audit or disable them yourself. Storing keys in configuration files is insecure.',
  },
  {
    id: 'saa-006',
    domain: 1,
    question:
      'A mobile application needs to let users sign up and sign in with email and password or with social identity providers. Signed-in users must then receive temporary AWS credentials to upload photos directly to Amazon S3. Which combination of services should a solutions architect use?',
    options: [
      'IAM users for each app user, with access keys embedded in the app',
      'Amazon Cognito user pools for authentication and Amazon Cognito identity pools for temporary AWS credentials',
      'AWS IAM Identity Center with permission sets',
      'AWS Directory Service for Microsoft Active Directory',
    ],
    answer: [1],
    explanation:
      'Cognito user pools provide sign-up and sign-in, including social and SAML federation. Cognito identity pools exchange tokens for temporary, limited-privilege AWS credentials. IAM Identity Center is for workforce access, not customer-facing apps.',
  },
  {
    id: 'saa-007',
    domain: 1,
    question:
      'An Amazon RDS for PostgreSQL DB instance was created without encryption. The company now needs the database to be encrypted at rest. What should a solutions architect do?',
    options: [
      'Modify the DB instance and turn on encryption',
      'Take a snapshot, copy the snapshot with encryption enabled, and restore a new DB instance from the encrypted copy',
      'Enable SSL/TLS connections to the DB instance',
      'Create an encrypted read replica from the unencrypted instance and promote it',
    ],
    answer: [1],
    explanation:
      'You cannot enable encryption on an existing unencrypted RDS instance, and you cannot create an encrypted read replica of an unencrypted instance. The supported path is snapshot, encrypted snapshot copy, and restore. SSL/TLS protects data in transit, not at rest.',
  },
  {
    id: 'saa-008',
    domain: 1,
    question:
      'A company has a public web application behind Amazon CloudFront. The company wants to block requests from specific countries and limit the rate of requests from any single IP address. Which solution requires the LEAST operational effort?',
    options: [
      'Associate an AWS WAF web ACL with the CloudFront distribution that has a geo match rule and a rate-based rule',
      'Use network ACLs in the origin VPC to block the countries\' IP ranges',
      'Run a fleet of EC2 proxy instances that filter requests',
      'Use security groups on the origin to deny traffic from the countries',
    ],
    answer: [0],
    explanation:
      'AWS WAF supports geo match statements and rate-based rules, and it filters requests at CloudFront edge locations. NACL- and security-group-based approaches need large, changing IP lists (security groups do not support deny rules at all) and would only see CloudFront IPs anyway.',
  },
  {
    id: 'saa-009',
    domain: 1,
    question:
      'An application on Amazon EC2 connects to an Amazon RDS for MySQL database. The database credentials are hard-coded in the application. The company wants to remove the hard-coded credentials and rotate them automatically every 30 days. Which solution meets these requirements?',
    options: [
      'Store the credentials in AWS Secrets Manager, enable automatic rotation, and grant the EC2 instance role permission to read the secret',
      'Store the credentials in an encrypted Amazon S3 object and rotate them with a cron job',
      'Store the credentials in the EC2 user data script',
      'Store the credentials in AWS Systems Manager Parameter Store as String parameters',
    ],
    answer: [0],
    explanation:
      'Secrets Manager stores secrets encrypted with KMS and has built-in automatic rotation for RDS credentials. The application reads the secret at runtime by using its IAM role. Parameter Store does not offer native rotation, and plain String parameters are not encrypted.',
  },
  {
    id: 'saa-010',
    domain: 1,
    question:
      'A company has an Amazon S3 bucket in Account A. An application running under an IAM role in Account B needs read access to the bucket. Which combination of steps is required? (Select TWO.)',
    options: [
      'Add a bucket policy in Account A that allows s3:GetObject for the Account B role\'s ARN',
      'Attach an IAM policy to the role in Account B that allows s3:GetObject on the bucket',
      'Enable S3 Cross-Region Replication to Account B',
      'Turn off S3 Block Public Access on the bucket',
      'Create a VPC peering connection between the two accounts',
    ],
    answer: [0, 1],
    explanation:
      'Cross-account access needs both sides to allow it. The resource-based bucket policy in Account A must trust the principal, and the identity-based policy in Account B must allow the action. Cross-account access by a specific principal is not public access, and networking has nothing to do with IAM authorization.',
  },
  {
    id: 'saa-011',
    domain: 1,
    question:
      'EC2 instances in a private subnet must download software updates from the internet. The instances must not be reachable from the internet. Which solution provides this with the LEAST operational overhead?',
    options: [
      'Deploy a NAT gateway in a public subnet and add a 0.0.0.0/0 route to it from the private subnet route table',
      'Attach an internet gateway and add a 0.0.0.0/0 route from the private subnet to it',
      'Deploy a NAT instance in the private subnet',
      'Assign public IP addresses to the instances and restrict security groups',
    ],
    answer: [0],
    explanation:
      'A NAT gateway is managed, highly available within an AZ, and allows outbound-only connections from private subnets. A NAT instance must be placed in a public subnet and managed by you. Routing private subnets directly to an internet gateway or assigning public IPs would expose the instances.',
  },
  {
    id: 'saa-012',
    domain: 1,
    question:
      'A company must keep audit log files in Amazon S3 for 7 years. Nobody, including the root user, may delete or overwrite the files during that period. Which solution meets this requirement?',
    options: [
      'Enable S3 Versioning and MFA Delete',
      'Enable S3 Object Lock in compliance mode with a 7-year retention period',
      'Enable S3 Object Lock in governance mode with a 7-year retention period',
      'Use a bucket policy that denies s3:DeleteObject',
    ],
    answer: [1],
    explanation:
      'In compliance mode, no user, including the root user, can overwrite or delete a protected object version, or shorten its retention, until the period ends. Governance mode lets users with special permissions bypass the lock. A bucket policy can be edited by an administrator.',
  },

  // ───────────── Domain 2: Design Resilient Architectures ─────────────
  {
    id: 'saa-101',
    domain: 2,
    question:
      'A company runs a production MySQL database on Amazon RDS. The company needs automatic failover with no data loss if the primary database\'s Availability Zone becomes unavailable. What should a solutions architect do?',
    options: [
      'Create a read replica in another AZ and promote it manually when needed',
      'Enable a Multi-AZ deployment for the DB instance',
      'Take automated snapshots every 5 minutes',
      'Deploy the DB instance on a larger instance class',
    ],
    answer: [1],
    explanation:
      'RDS Multi-AZ replicates data synchronously to a standby in another AZ and fails over automatically, usually within a couple of minutes. Read replicas use asynchronous replication, so they can lose recent writes, and promotion is a manual step. Snapshots require a restore.',
  },
  {
    id: 'saa-102',
    domain: 2,
    question:
      'An order processing system has a web tier that sends orders directly to a processing tier. During traffic spikes, the processing tier is overwhelmed and orders are lost. What should a solutions architect do to make the system more resilient?',
    options: [
      'Increase the instance size of the processing tier',
      'Put an Amazon SQS queue between the tiers and have the processing tier poll the queue',
      'Use Amazon SNS to push orders directly to the processing instances',
      'Add an Application Load Balancer in front of the web tier',
    ],
    answer: [1],
    explanation:
      'An SQS queue decouples the tiers and buffers orders during spikes, so none are lost. The processing tier works through the queue at its own pace and can scale based on queue depth. SNS pushes messages immediately and does not buffer them for a slow consumer.',
  },
  {
    id: 'saa-103',
    domain: 2,
    question:
      'A company needs a disaster recovery strategy for a critical application. The RTO is 15 minutes, the RPO is 1 minute, and the company wants to keep costs lower than running a full second production environment. A scaled-down but fully functional copy of the environment can run in a second Region. Which DR strategy is this?',
    options: ['Backup and restore', 'Pilot light', 'Warm standby', 'Multi-site active/active'],
    answer: [2],
    explanation:
      'Warm standby keeps a scaled-down but fully functional copy running in another Region, which is scaled up during failover. That supports RTOs in minutes. Pilot light keeps only core components, such as replicated data, running, so recovery takes longer. Active/active is the most expensive option.',
  },
  {
    id: 'saa-104',
    domain: 2,
    question:
      'A web application runs on EC2 instances in an Auto Scaling group behind an Application Load Balancer. Users report errors when an instance becomes unhealthy, because the instance keeps running until someone replaces it. How can a solutions architect make the group replace instances that fail application checks?',
    options: [
      'Configure the Auto Scaling group to use Elastic Load Balancing health checks',
      'Enable detailed monitoring on the instances',
      'Increase the minimum capacity of the Auto Scaling group',
      'Use a Network Load Balancer instead',
    ],
    answer: [0],
    explanation:
      'By default, Auto Scaling uses EC2 status checks, which only detect instance-level problems. When you turn on ELB health checks, Auto Scaling also replaces instances that the load balancer marks unhealthy, such as instances where the application has failed.',
  },
  {
    id: 'saa-105',
    domain: 2,
    question:
      'A company hosts a website in us-east-1. It wants DNS to automatically route users to a static backup site in another Region if the primary site becomes unhealthy. Which solution meets this requirement?',
    options: [
      'Amazon Route 53 failover routing with health checks on the primary record',
      'Amazon Route 53 simple routing with two IP addresses',
      'An Application Load Balancer with targets in both Regions',
      'Amazon CloudFront with geo restriction',
    ],
    answer: [0],
    explanation:
      'Route 53 failover routing sends traffic to the primary record while its health check passes, and to the secondary record when it fails. Simple routing returns values without health checks. An ALB cannot register targets in another Region.',
  },
  {
    id: 'saa-106',
    domain: 2,
    question:
      'A company stores critical objects in an Amazon S3 bucket in eu-west-1. For compliance, a copy of every new object must exist in eu-central-1 automatically. What should a solutions architect configure?',
    options: [
      'S3 Cross-Region Replication (CRR) with versioning enabled on both buckets',
      'S3 Same-Region Replication (SRR)',
      'S3 Transfer Acceleration',
      'An S3 Lifecycle rule that transitions objects to eu-central-1',
    ],
    answer: [0],
    explanation:
      'CRR automatically and asynchronously copies new objects to a bucket in another Region. S3 Replication requires versioning on both the source and destination buckets. Lifecycle rules change storage classes; they cannot move objects to another Region.',
  },
  {
    id: 'saa-107',
    domain: 2,
    question:
      'A stateless web application runs on a single EC2 instance. The company wants the application to tolerate the loss of an entire Availability Zone. Which combination of actions should a solutions architect take? (Select TWO.)',
    options: [
      'Create an Auto Scaling group that spans at least two Availability Zones',
      'Place an Application Load Balancer in front of the instances, enabled in the same Availability Zones',
      'Move the instance to a larger instance type',
      'Create a cluster placement group',
      'Attach a second Elastic IP address to the instance',
    ],
    answer: [0, 1],
    explanation:
      'An Auto Scaling group across multiple AZs maintains capacity if an AZ fails, and an ALB spreads traffic across healthy instances in those AZs. A cluster placement group packs instances close together in one AZ, which reduces resilience.',
  },
  {
    id: 'saa-108',
    domain: 2,
    question:
      'A company runs an Amazon Aurora MySQL database in a single Region. It needs a recovery Region with an RPO of about 1 second and an RTO of under 1 minute in case of a Regional outage. Which solution meets these requirements?',
    options: [
      'Aurora Global Database with a secondary Region cluster',
      'Daily automated snapshots copied to another Region',
      'Aurora Replicas in other Availability Zones of the same Region',
      'AWS Backup with a cross-Region copy every hour',
    ],
    answer: [0],
    explanation:
      'Aurora Global Database replicates storage to secondary Regions with typical lag under 1 second, and a secondary Region can be promoted in about a minute. In-Region replicas do not protect against a Regional outage, and snapshot-based approaches have much larger RPOs and RTOs.',
  },
  {
    id: 'saa-109',
    domain: 2,
    question:
      'A workflow processes insurance claims in several steps. Some steps call AWS Lambda functions, some wait for human approval, and failed steps must be retried automatically. Which service should a solutions architect use to coordinate the workflow?',
    options: ['AWS Step Functions', 'Amazon SQS FIFO queues', 'Amazon EventBridge Scheduler', 'AWS Batch'],
    answer: [0],
    explanation:
      'AWS Step Functions orchestrates multi-step workflows as state machines. It has built-in retry and error handling and supports waiting for callbacks, such as human approval. Queues and schedulers do not track workflow state across steps.',
  },
  {
    id: 'saa-110',
    domain: 2,
    question:
      'A company processes messages from an Amazon SQS standard queue. Some messages contain malformed data and fail repeatedly. These failures block other processing and fill the logs. What should a solutions architect do?',
    options: [
      'Configure a dead-letter queue with a maxReceiveCount redrive policy',
      'Increase the visibility timeout to 12 hours',
      'Switch to an SQS FIFO queue',
      'Decrease the message retention period to 1 minute',
    ],
    answer: [0],
    explanation:
      'A dead-letter queue (DLQ) receives messages that fail processing more than maxReceiveCount times. That isolates problem messages for later analysis without blocking the main queue. The other changes do not isolate bad messages, and a short retention period would lose good ones.',
  },
  {
    id: 'saa-111',
    domain: 2,
    question:
      'A company wants to back up Amazon EC2 volumes, Amazon RDS databases, Amazon EFS file systems, and Amazon DynamoDB tables using one central policy, and copy the backups to another Region. Which service should a solutions architect use?',
    options: ['AWS Backup', 'Amazon Data Lifecycle Manager', 'AWS DataSync', 'AWS Elastic Disaster Recovery'],
    answer: [0],
    explanation:
      'AWS Backup centrally manages backup plans across many AWS services and supports cross-Region and cross-account copies. Data Lifecycle Manager handles only EBS snapshots and EBS-backed AMIs. DataSync transfers data, and Elastic Disaster Recovery replicates servers for failover.',
  },

  // ───────────── Domain 3: Design High-Performing Architectures ─────────────
  {
    id: 'saa-201',
    domain: 3,
    question:
      'A news website runs on Amazon RDS for MySQL. Most traffic is read-only, and during peak hours the database CPU is near 100%. The company wants to improve read performance with minimal application changes. Which solution should a solutions architect recommend?',
    options: [
      'Add RDS read replicas and send read queries to them',
      'Enable Multi-AZ on the DB instance',
      'Move the database to Amazon S3',
      'Increase the allocated storage of the DB instance',
    ],
    answer: [0],
    explanation:
      'Read replicas offload read traffic from the primary instance. The Multi-AZ standby (in a classic Multi-AZ DB instance deployment) cannot serve reads; it exists only for failover. Adding storage does not address CPU load from reads.',
  },
  {
    id: 'saa-202',
    domain: 3,
    question:
      'An application repeatedly runs the same complex queries against a relational database, and the results change only every few minutes. The company wants to reduce database load and provide sub-millisecond response times. What should a solutions architect do?',
    options: [
      'Cache query results in Amazon ElastiCache',
      'Use Amazon S3 Glacier to store query results',
      'Change to a larger EBS volume',
      'Enable Multi-AZ',
    ],
    answer: [0],
    explanation:
      'Amazon ElastiCache (Redis OSS, Valkey, or Memcached) is an in-memory cache with sub-millisecond latency. Caching frequently requested results takes repeat work off the database.',
  },
  {
    id: 'saa-203',
    domain: 3,
    question:
      'A company uses DynamoDB for a gaming leaderboard. Read requests have grown, and the company needs microsecond read latency for popular items without changing the data model. What should a solutions architect recommend?',
    options: [
      'Add Amazon DynamoDB Accelerator (DAX) in front of the table',
      'Create a global secondary index',
      'Migrate the table to Amazon RDS',
      'Enable DynamoDB Streams',
    ],
    answer: [0],
    explanation:
      'DAX is a fully managed in-memory cache for DynamoDB. It reduces read response times from milliseconds to microseconds and requires minimal code changes because its API is compatible with DynamoDB.',
  },
  {
    id: 'saa-204',
    domain: 3,
    question:
      'Users around the world upload large files to an Amazon S3 bucket in us-east-1 and report slow uploads. Which solution improves upload speed with the LEAST effort?',
    options: [
      'Enable S3 Transfer Acceleration on the bucket',
      'Create buckets in every Region and replicate them',
      'Use AWS Snowball for each user',
      'Increase the bucket\'s storage class to S3 Standard',
    ],
    answer: [0],
    explanation:
      'S3 Transfer Acceleration routes uploads through CloudFront edge locations and then over the AWS backbone network to the bucket, which speeds up long-distance transfers. Multipart upload also improves throughput for large files.',
  },
  {
    id: 'saa-205',
    domain: 3,
    question:
      'A high-performance computing (HPC) application runs on many EC2 instances that exchange large amounts of data with each other. It needs the lowest possible network latency and the highest throughput between instances. Which placement strategy should a solutions architect use?',
    options: ['Cluster placement group', 'Spread placement group', 'Partition placement group', 'Instances spread across multiple Regions'],
    answer: [0],
    explanation:
      'A cluster placement group packs instances close together inside one AZ to provide low latency and high network throughput, which tightly coupled HPC workloads need. Spread and partition placement groups spread instances apart to reduce correlated failures.',
  },
  {
    id: 'saa-206',
    domain: 3,
    question:
      'A company needs to collect and process clickstream data from millions of devices in real time. Multiple applications must be able to read the same data stream independently, and the data must be kept for replay for up to 7 days. Which service should a solutions architect use?',
    options: ['Amazon Kinesis Data Streams', 'Amazon SQS standard queues', 'Amazon SNS', 'AWS Glue'],
    answer: [0],
    explanation:
      'Kinesis Data Streams ingests real-time data at scale, lets multiple consumers read the same stream independently, and keeps data for 24 hours by default, extendable up to 365 days. With SQS, a message is deleted after a consumer processes it, so multiple apps cannot replay the same data.',
  },
  {
    id: 'saa-207',
    domain: 3,
    question:
      'A company stores log files in Amazon S3 and wants to run ad hoc SQL queries on them without loading the data into a database or managing infrastructure. Which service should a solutions architect use?',
    options: ['Amazon Athena', 'Amazon Redshift provisioned cluster', 'Amazon RDS for PostgreSQL', 'Amazon EMR on EC2'],
    answer: [0],
    explanation:
      'Amazon Athena is a serverless, interactive query service that runs standard SQL directly against data in S3. You pay per amount of data scanned. Redshift, RDS, and EMR on EC2 require loading data or managing clusters.',
  },
  {
    id: 'saa-208',
    domain: 3,
    question:
      'A database on an EC2 instance needs consistent storage performance of 40,000 IOPS on a single EBS volume, with sub-millisecond latency. Which EBS volume type should a solutions architect choose?',
    options: [
      'Provisioned IOPS SSD (io2 Block Express)',
      'Throughput Optimized HDD (st1)',
      'Cold HDD (sc1)',
      'General Purpose SSD (gp2) with a 100 GiB volume',
    ],
    answer: [0],
    explanation:
      'Provisioned IOPS SSD volumes (io2 Block Express) are designed for I/O-intensive databases that need sustained high IOPS and sub-millisecond latency. HDD volumes are optimized for throughput, not IOPS. A 100 GiB gp2 volume provides a baseline of only 300 IOPS (3 IOPS per GiB).',
  },
  {
    id: 'saa-209',
    domain: 3,
    question:
      'A multiplayer gaming company uses UDP and needs to improve availability and performance for global players. It needs static anycast IP addresses and fast regional failover. Which service should a solutions architect use?',
    options: ['AWS Global Accelerator', 'Amazon CloudFront', 'Amazon Route 53 latency routing', 'Application Load Balancer'],
    answer: [0],
    explanation:
      'AWS Global Accelerator provides two static anycast IP addresses, routes TCP and UDP traffic over the AWS global network to the best endpoint, and fails over quickly. CloudFront is optimized for HTTP(S) content caching, and an ALB does not support UDP.',
  },
  {
    id: 'saa-210',
    domain: 3,
    question:
      'A REST API built on Amazon API Gateway and AWS Lambda receives many identical GET requests. Responses can be up to 5 minutes old. The company wants to reduce latency and the number of Lambda invocations. What should a solutions architect do?',
    options: [
      'Enable API Gateway caching for the stage with a 300-second TTL',
      'Increase the memory of the Lambda functions',
      'Enable Lambda provisioned concurrency',
      'Switch to an SQS queue in front of Lambda',
    ],
    answer: [0],
    explanation:
      'API Gateway stage caching serves repeated responses from the cache for the TTL, which reduces backend calls and latency. More memory or provisioned concurrency makes each invocation faster but does not reduce how many invocations happen.',
  },
  {
    id: 'saa-211',
    domain: 3,
    question:
      'A Windows-based application running on EC2 needs shared file storage that supports the SMB protocol and integrates with Microsoft Active Directory. Which service should a solutions architect choose?',
    options: ['Amazon FSx for Windows File Server', 'Amazon EFS', 'Amazon FSx for Lustre', 'Amazon S3'],
    answer: [0],
    explanation:
      'FSx for Windows File Server provides fully managed Windows-native file shares over SMB with Active Directory integration. Amazon EFS uses NFS and is aimed at Linux workloads. FSx for Lustre is for HPC.',
  },
  {
    id: 'saa-212',
    domain: 3,
    question:
      'A company needs to transfer 50 TB of on-premises file data to Amazon S3 over its existing 1 Gbps internet connection. The transfer must be automated, encrypted in transit, and include data integrity validation. Which service should a solutions architect use?',
    options: ['AWS DataSync', 'AWS Database Migration Service', 'Amazon Kinesis Data Firehose', 'S3 Lifecycle policies'],
    answer: [0],
    explanation:
      'AWS DataSync automates online transfers between on-premises storage and AWS storage services. It encrypts data in transit, validates integrity, and handles scheduling and retries. At 1 Gbps, 50 TB takes roughly 5 days at full speed, which is often acceptable for online transfer.',
  },

  // ───────────── Domain 4: Design Cost-Optimized Architectures ─────────────
  {
    id: 'saa-301',
    domain: 4,
    question:
      'A company stores application logs in Amazon S3. Logs are accessed often for 30 days, rarely between 30 and 90 days, and must be kept for 1 year with no access expected after 90 days. Which solution is the MOST cost-effective?',
    options: [
      'Create an S3 Lifecycle policy: S3 Standard → S3 Standard-IA after 30 days → S3 Glacier Deep Archive after 90 days → expire after 365 days',
      'Keep all logs in S3 Standard and delete them after 365 days',
      'Store all logs in S3 One Zone-IA from day one',
      'Move logs to Amazon EBS cold HDD volumes after 30 days',
    ],
    answer: [0],
    explanation:
      'Lifecycle transitions match storage class to access patterns. Standard-IA is cheaper for rarely accessed data that still needs millisecond access, and Glacier Deep Archive is the cheapest for data that is not expected to be accessed. Expiration then deletes objects after 1 year. Note that Standard-IA requires objects to be at least 30 days old before transition.',
  },
  {
    id: 'saa-302',
    domain: 4,
    question:
      'A company has an S3 bucket with millions of objects whose access patterns are unknown and change over time. The company wants to reduce storage costs automatically without retrieval fees or operational overhead. Which storage class should a solutions architect recommend?',
    options: ['S3 Intelligent-Tiering', 'S3 Standard-IA', 'S3 Glacier Flexible Retrieval', 'S3 One Zone-IA'],
    answer: [0],
    explanation:
      'S3 Intelligent-Tiering moves objects between access tiers automatically based on usage, with no retrieval fees. It charges a small monitoring fee per object (objects smaller than 128 KB are not monitored or auto-tiered). Standard-IA and Glacier charge retrieval fees.',
  },
  {
    id: 'saa-303',
    domain: 4,
    question:
      'A company runs a nightly data processing job on EC2 that takes about 2 hours. The job can be interrupted and restarted from checkpoints. Which purchasing option is the MOST cost-effective?',
    options: ['Spot Instances', 'On-Demand Instances', 'Reserved Instances with a 3-year term', 'Dedicated Hosts'],
    answer: [0],
    explanation:
      'Spot Instances offer large discounts compared to On-Demand. They suit fault-tolerant, interruptible workloads, especially ones that save checkpoints. A Reserved Instance for a 2-hour daily job would pay for capacity that sits unused most of the day.',
  },
  {
    id: 'saa-304',
    domain: 4,
    question:
      'A company runs EC2 instances in several instance families and Regions, and it also uses AWS Fargate and AWS Lambda. Usage is steady overall, but the company often changes instance types. Which pricing model gives the most savings with the MOST flexibility?',
    options: ['Compute Savings Plans', 'EC2 Instance Savings Plans', 'Standard Reserved Instances', 'Spot Instances'],
    answer: [0],
    explanation:
      'Compute Savings Plans apply automatically to EC2 usage regardless of instance family, size, OS, tenancy, or Region, and also to Fargate and Lambda. EC2 Instance Savings Plans and Standard RIs are tied to an instance family in a specific Region.',
  },
  {
    id: 'saa-305',
    domain: 4,
    question:
      'A development team uses an Amazon RDS database only during business hours (about 50 hours per week). Which change reduces cost the MOST with little effort?',
    options: [
      'Stop the DB instance outside business hours using a scheduled automation',
      'Buy a 3-year Reserved Instance for the DB instance',
      'Enable Multi-AZ',
      'Increase the backup retention period',
    ],
    answer: [0],
    explanation:
      'When an RDS instance is stopped, you do not pay instance hours (storage is still billed). Stopping it for about 118 of 168 hours each week saves most of the compute cost. Note that RDS restarts a stopped instance automatically after 7 days, so the schedule must stop it again. A Reserved Instance pays for all hours, and Multi-AZ adds cost.',
  },
  {
    id: 'saa-306',
    domain: 4,
    question:
      'A company has an application with unpredictable traffic: long periods of no use and sudden bursts. It currently runs on always-on EC2 instances that are mostly idle. Which architecture is the MOST cost-effective?',
    options: [
      'Rebuild the application with Amazon API Gateway, AWS Lambda, and Amazon DynamoDB on-demand capacity',
      'Buy Reserved Instances for the current EC2 instances',
      'Move to larger EC2 instances to handle bursts',
      'Use Dedicated Hosts',
    ],
    answer: [0],
    explanation:
      'Serverless services charge per request or per use and scale to zero when idle, which suits unpredictable, spiky workloads. Reserved Instances lower the hourly price but still pay for idle capacity.',
  },
  {
    id: 'saa-307',
    domain: 4,
    question:
      'Several EC2 instances in private subnets in three Availability Zones send large amounts of data to Amazon S3 through a single NAT gateway. The NAT gateway data processing charges are high. How can a solutions architect reduce costs?',
    options: [
      'Add a gateway VPC endpoint for Amazon S3',
      'Deploy a NAT gateway in every Availability Zone',
      'Replace the NAT gateway with an internet gateway for private subnets',
      'Enable S3 Transfer Acceleration',
    ],
    answer: [0],
    explanation:
      'Gateway endpoints for S3 have no hourly or per-GB charges, and S3 traffic then bypasses the NAT gateway. Adding NAT gateways in every AZ improves resilience and avoids cross-AZ charges, but it does not remove the processing charges. Transfer Acceleration adds cost.',
  },
  {
    id: 'saa-308',
    domain: 4,
    question:
      'A company wants recommendations for right-sizing its EC2 instances, EBS volumes, and Lambda functions, based on historical utilization metrics. Which service should a solutions architect use?',
    options: ['AWS Compute Optimizer', 'AWS Pricing Calculator', 'AWS Budgets', 'Amazon Inspector'],
    answer: [0],
    explanation:
      'AWS Compute Optimizer uses machine learning on historical utilization data to recommend optimal resource configurations for EC2, Auto Scaling groups, EBS, Lambda, and other services.',
  },
  {
    id: 'saa-309',
    domain: 4,
    question:
      'A company runs a DynamoDB table with steady, predictable traffic that varies little throughout the day. The table currently uses on-demand capacity mode. How can the company reduce costs?',
    options: [
      'Switch to provisioned capacity mode with auto scaling, and consider reserved capacity',
      'Enable DynamoDB Accelerator (DAX)',
      'Add global secondary indexes',
      'Enable point-in-time recovery',
    ],
    answer: [0],
    explanation:
      'For predictable workloads, provisioned capacity (with auto scaling for small fluctuations) is usually cheaper than on-demand, and reserved capacity can lower costs further. On-demand is best for unknown or spiky traffic. DAX, GSIs, and PITR all add cost.',
  },
  {
    id: 'saa-310',
    domain: 4,
    question:
      'A company stores backup files that it must keep for 5 years. The files are retrieved about once a year, and retrieval within 3–5 hours is acceptable. Which S3 storage class is the MOST cost-effective while meeting the retrieval requirement?',
    options: [
      'S3 Glacier Flexible Retrieval',
      'S3 Standard',
      'S3 Glacier Instant Retrieval',
      'S3 Standard-IA',
    ],
    answer: [0],
    explanation:
      'S3 Glacier Flexible Retrieval offers standard retrievals in 3–5 hours at a lower storage cost than the millisecond-access classes. Glacier Instant Retrieval and Standard-IA cost more to store and provide millisecond access the company does not need. (Deep Archive standard retrievals can take up to 12 hours, which would not meet the requirement.)',
  },
  {
    id: 'saa-311',
    domain: 4,
    question:
      'A company runs containerized microservices with variable load on Amazon ECS. It wants to stop managing and patching EC2 container instances and pay only for the resources each task uses. Which solution meets these requirements?',
    options: [
      'Run the ECS tasks on AWS Fargate',
      'Run the ECS tasks on Dedicated Hosts',
      'Move the containers to a single large EC2 instance',
      'Use Amazon EKS with self-managed node groups',
    ],
    answer: [0],
    explanation:
      'AWS Fargate is serverless compute for containers. You do not manage servers, and you pay for the vCPU and memory that your tasks request. Fargate Spot can reduce cost further for interruptible tasks. Self-managed node groups still require managing EC2 instances.',
  },
  {
    id: 'saa-312',
    domain: 4,
    question:
      'A company transfers about 20 TB per month from Amazon S3 to users on the internet. Most downloads are the same popular files. How can a solutions architect reduce data transfer costs and improve performance?',
    options: [
      'Serve the content through an Amazon CloudFront distribution with the S3 bucket as the origin',
      'Move the files to Amazon EFS',
      'Enable S3 Transfer Acceleration for downloads',
      'Replicate the bucket to every Region',
    ],
    answer: [0],
    explanation:
      'Data transfer from S3 to CloudFront is free, and CloudFront\'s per-GB delivery price is generally lower than S3 internet egress. Caching popular files at edge locations also lowers latency. Transfer Acceleration and cross-Region replication add cost.',
  },
  {
    id: 'saa-313',
    domain: 4,
    question:
      'A company keeps 200 TB of rarely accessed files on on-premises storage arrays that are reaching end of life. On-premises applications must keep accessing the files through an SMB/NFS file share, with recently used files cached locally for low latency. Which solution is the MOST cost-effective?',
    options: [
      'Deploy AWS Storage Gateway Amazon S3 File Gateway and store the files in Amazon S3',
      'Buy new on-premises storage arrays',
      'Move all files to Amazon EBS volumes attached to an EC2 file server',
      'Use AWS Direct Connect with Amazon EFS for all access',
    ],
    answer: [0],
    explanation:
      'S3 File Gateway presents NFS/SMB file shares on premises, caches recently used data locally, and stores the files as objects in low-cost S3 storage classes. EBS-based file servers cost much more per GB for 200 TB of rarely accessed data.',
  },

  // ───── Additional Domain 1 questions ─────
  {
    id: 'saa-013',
    domain: 1,
    question:
      'A company wants to connect 30 VPCs across several AWS accounts, plus its on-premises network over a VPN, with a central hub. Managing many VPC peering connections has become too complex. Which solution should a solutions architect recommend?',
    options: [
      'AWS Transit Gateway, shared with the other accounts through AWS Resource Access Manager',
      'A full mesh of VPC peering connections',
      'An internet gateway in each VPC',
      'Gateway VPC endpoints in each VPC',
    ],
    answer: [0],
    explanation:
      'AWS Transit Gateway is a regional hub that connects VPCs and on-premises networks (VPN or Direct Connect) and supports transitive routing. AWS RAM shares it across accounts. VPC peering is not transitive, so a full mesh of 30 VPCs needs 435 connections.',
  },
  {
    id: 'saa-014',
    domain: 1,
    question:
      'A SaaS provider wants to expose a service running behind a Network Load Balancer in its VPC to hundreds of customer VPCs. Customers must reach the service privately, without VPC peering and without overlapping-CIDR problems. Which solution meets these requirements?',
    options: [
      'Create a VPC endpoint service (AWS PrivateLink) for the Network Load Balancer, and have customers create interface VPC endpoints',
      'Create a VPC peering connection with each customer VPC',
      'Expose the service through a public Application Load Balancer',
      'Use an AWS Site-to-Site VPN to each customer',
    ],
    answer: [0],
    explanation:
      'With AWS PrivateLink, consumers access the service through an interface endpoint (an ENI with a private IP) in their own VPC. Traffic stays on the AWS network, and overlapping CIDRs do not matter. Peering does not allow overlapping CIDRs and does not scale to hundreds of customers.',
  },
  {
    id: 'saa-015',
    domain: 1,
    question:
      'A company wants to make sure that objects can be uploaded to an S3 bucket only if they are encrypted with SSE-KMS, and that all requests to the bucket use HTTPS. Which bucket policy conditions should a solutions architect use? (Select TWO.)',
    options: [
      'Deny s3:PutObject when s3:x-amz-server-side-encryption is not "aws:kms"',
      'Deny all S3 actions when aws:SecureTransport is "false"',
      'Allow s3:PutObject only when aws:MultiFactorAuthPresent is "true"',
      'Deny all S3 actions when aws:SourceIp is in the company\'s IP range',
      'Allow s3:* for Principal "*"',
    ],
    answer: [0, 1],
    explanation:
      'A Deny statement on the s3:x-amz-server-side-encryption condition key enforces SSE-KMS on uploads, and denying requests where aws:SecureTransport is false enforces HTTPS. (S3 default bucket encryption with SSE-KMS is another way to encrypt new objects automatically.) The other options either do not meet the requirement or open the bucket.',
  },
  {
    id: 'saa-016',
    domain: 1,
    question:
      'A company runs a three-tier application in a VPC. The security team wants an additional, stateless layer of protection that blocks a specific malicious IP address range at the subnet level. What should a solutions architect use?',
    options: [
      'A network ACL deny rule on the subnets',
      'A security group deny rule on the instances',
      'An IAM policy that denies the IP range',
      'An AWS Shield Standard rule',
    ],
    answer: [0],
    explanation:
      'Network ACLs are stateless, operate at the subnet level, and support explicit allow and deny rules, evaluated in rule-number order. Security groups support only allow rules. IAM policies control API access, not network packets to instances.',
  },
  {
    id: 'saa-017',
    domain: 1,
    question:
      'A company wants to centrally create new AWS accounts with a pre-configured, governed baseline: centralized logging, guardrails, and IAM Identity Center access. Which service provides this with the LEAST operational effort?',
    options: ['AWS Control Tower', 'AWS CloudFormation StackSets only', 'AWS Config conformance packs only', 'AWS Service Catalog only'],
    answer: [0],
    explanation:
      'AWS Control Tower sets up and governs a multi-account landing zone based on best practices. It includes Account Factory for provisioning accounts, preventive and detective controls (guardrails), centralized logging, and IAM Identity Center. The other services are building blocks you would have to assemble yourself.',
  },
  {
    id: 'saa-018',
    domain: 1,
    question:
      'A company stores sensitive files in Amazon S3. It requires that encryption keys be generated and stored in single-tenant hardware security modules (HSMs) that only the company controls, validated to FIPS 140-3 Level 3. Which solution meets this requirement?',
    options: [
      'Use AWS CloudHSM, optionally connected to AWS KMS as a custom key store',
      'Use SSE-S3',
      'Use AWS KMS with AWS managed keys',
      'Use AWS Secrets Manager to store the keys',
    ],
    answer: [0],
    explanation:
      'AWS CloudHSM provides dedicated, single-tenant HSMs in your VPC that you fully control. A KMS custom key store backed by CloudHSM lets you keep using SSE-KMS integrations while keys are kept in your own HSMs. Standard KMS HSMs are multi-tenant and managed by AWS.',
  },
  {
    id: 'saa-019',
    domain: 1,
    question:
      'An Amazon API Gateway REST API is used by a single-page web application. Only users who have signed in through the company\'s Amazon Cognito user pool should be able to call the API. What is the simplest way to enforce this?',
    options: [
      'Configure a Cognito user pool authorizer on the API methods',
      'Use API keys and usage plans',
      'Restrict the API with a resource policy based on the users\' IP addresses',
      'Put the API in a private subnet',
    ],
    answer: [0],
    explanation:
      'A Cognito user pool authorizer validates the JWT that the user receives at sign-in before API Gateway forwards the request. API keys are for metering and throttling clients, not for authenticating users.',
  },
  {
    id: 'saa-020',
    domain: 1,
    question:
      'A company must use AWS KMS keys that are protected by a key policy so that only a specific IAM role can use them to decrypt data, even if other administrators have broad IAM permissions. Which statement about KMS access control is correct?',
    options: [
      'Key policies are the primary way to control access to KMS keys. If the key policy does not allow access, an IAM policy alone cannot grant it',
      'IAM policies always override KMS key policies',
      'KMS keys can be accessed by any user with the AdministratorAccess managed policy, regardless of key policy',
      'KMS keys do not support resource-based policies',
    ],
    answer: [0],
    explanation:
      'Every KMS key has a key policy. IAM policies are effective only when the key policy allows them, for example through the default statement that delegates to the account. By writing a restrictive key policy you can limit decrypt operations to specific principals.',
  },

  // ───── Additional Domain 2 questions ─────
  {
    id: 'saa-112',
    domain: 2,
    question:
      'A company runs a stateful web application on EC2 instances behind an Application Load Balancer. Session data is stored in memory on each instance, so users lose their sessions when Auto Scaling terminates an instance. How can a solutions architect make the application resilient to instance loss?',
    options: [
      'Store session data in Amazon ElastiCache or Amazon DynamoDB',
      'Enable sticky sessions on the ALB',
      'Use larger EC2 instances',
      'Disable scale-in for the Auto Scaling group',
    ],
    answer: [0],
    explanation:
      'Moving session state to a shared external store makes the web tier stateless, so any instance can serve any user and instances can be replaced safely. Sticky sessions still lose sessions when an instance is terminated.',
  },
  {
    id: 'saa-113',
    domain: 2,
    question:
      'An image upload service stores files in Amazon S3. Each upload must trigger thumbnail generation, a metadata update, and content moderation. These run independently, and each must process every upload. Which architecture is the MOST loosely coupled?',
    options: [
      'Send S3 event notifications to an Amazon SNS topic that fans out to three Amazon SQS queues, one per processing service',
      'Have the upload service call each processing service synchronously in sequence',
      'Send S3 events to a single SQS queue that all three services poll',
      'Have each service list the bucket every minute to find new files',
    ],
    answer: [0],
    explanation:
      'The SNS-to-SQS fan-out pattern delivers a copy of each event to every subscribed queue, and each service processes its queue independently with buffering and retries. With a single shared queue, each message would be processed by only one service. (Amazon EventBridge rules can achieve a similar fan-out.)',
  },
  {
    id: 'saa-114',
    domain: 2,
    question:
      'A financial application uses Amazon SQS. Messages for each account must be processed exactly once and in the order they were sent. Which solution meets this requirement?',
    options: [
      'Use an SQS FIFO queue, with the account ID as the message group ID',
      'Use an SQS standard queue with a long visibility timeout',
      'Use Amazon SNS standard topics',
      'Use an SQS standard queue with a dead-letter queue',
    ],
    answer: [0],
    explanation:
      'FIFO queues preserve order within a message group and provide exactly-once processing through deduplication. Using the account ID as the message group ID keeps each account in order while different accounts are processed in parallel. Standard queues provide at-least-once delivery and best-effort ordering.',
  },
  {
    id: 'saa-115',
    domain: 2,
    question:
      'A company has a large on-premises VMware environment. It needs a disaster recovery solution in AWS that continuously replicates servers at the block level, with an RPO of seconds and an RTO of minutes, and launches recovery instances only when needed. Which service should a solutions architect use?',
    options: [
      'AWS Elastic Disaster Recovery',
      'AWS Backup with daily snapshots',
      'AWS DataSync',
      'AWS Application Migration Service with weekly sync',
    ],
    answer: [0],
    explanation:
      'AWS Elastic Disaster Recovery continuously replicates source servers into a low-cost staging area in AWS and launches recovery instances within minutes when needed, with RPOs in seconds. Daily backups cannot meet a seconds-level RPO.',
  },
  {
    id: 'saa-116',
    domain: 2,
    question:
      'A web application uses an Amazon Aurora MySQL cluster. During failovers, the application must reconnect quickly, and the company wants to reduce the number of open database connections created by many AWS Lambda functions. What should a solutions architect do?',
    options: [
      'Place Amazon RDS Proxy between the Lambda functions and the Aurora cluster',
      'Increase the max_connections parameter to its maximum',
      'Use an Application Load Balancer in front of Aurora',
      'Create a new Aurora cluster for each Lambda function',
    ],
    answer: [0],
    explanation:
      'RDS Proxy pools and shares database connections, which protects the database from connection storms from Lambda. It also reduces failover times by keeping application connections open and redirecting them to the new writer. Load balancers cannot front Aurora this way.',
  },
  {
    id: 'saa-117',
    domain: 2,
    question:
      'A company wants its EC2 Auto Scaling group to keep average CPU utilization near 50% automatically, adding and removing instances as needed. Which scaling policy is the simplest way to achieve this?',
    options: [
      'Target tracking scaling policy with a target of 50% average CPU',
      'Scheduled scaling actions every hour',
      'Simple scaling with a single CloudWatch alarm at 90%',
      'Manual scaling',
    ],
    answer: [0],
    explanation:
      'Target tracking works like a thermostat. You set a target metric value, and Auto Scaling creates and manages the CloudWatch alarms and adjusts capacity to keep the metric near the target.',
  },

  // ───── Additional Domain 3 questions ─────
  {
    id: 'saa-213',
    domain: 3,
    question:
      'A company stores large volumes of semi-structured JSON data. It needs a database that supports flexible schemas and MongoDB-compatible APIs, with fully managed scaling and backups. Which service should a solutions architect choose?',
    options: ['Amazon DocumentDB (with MongoDB compatibility)', 'Amazon Neptune', 'Amazon Timestream', 'Amazon RDS for MySQL'],
    answer: [0],
    explanation:
      'Amazon DocumentDB is a fully managed document database that is compatible with MongoDB APIs and drivers. Neptune is a graph database, and Timestream is for time-series data.',
  },
  {
    id: 'saa-214',
    domain: 3,
    question:
      'A company receives streaming data and needs to deliver it to Amazon S3 in near real time, converted to Apache Parquet format, without writing or managing consumer applications. Which service should a solutions architect use?',
    options: ['Amazon Data Firehose', 'Amazon Kinesis Data Streams with a custom EC2 consumer', 'Amazon SQS', 'AWS Batch'],
    answer: [0],
    explanation:
      'Amazon Data Firehose (formerly Kinesis Data Firehose) is a fully managed delivery service. It buffers, optionally transforms, and converts records (for example, to Parquet or ORC) and delivers them to destinations such as S3, Redshift, and OpenSearch, with no consumer code to manage.',
  },
  {
    id: 'saa-215',
    domain: 3,
    question:
      'An e-commerce website uses an Application Load Balancer. Requests for /api/* must go to one group of EC2 instances, and requests for /images/* must go to another group. Which feature should a solutions architect use?',
    options: [
      'ALB listener rules with path-based routing to different target groups',
      'Network Load Balancer with TCP listeners',
      'Amazon Route 53 weighted routing',
      'Gateway Load Balancer',
    ],
    answer: [0],
    explanation:
      'Application Load Balancers work at layer 7 and support listener rules based on path, host header, HTTP headers, query strings, and more, so each path can route to its own target group. NLBs work at layer 4 and cannot inspect URL paths.',
  },

  // ───── Additional Domain 4 question ─────
  {
    id: 'saa-314',
    domain: 4,
    question:
      'A company has a fleet of EC2 instances whose average CPU utilization is under 10% for weeks at a time, with occasional short bursts. Which change will MOST likely reduce cost while still handling the bursts?',
    options: [
      'Move to smaller burstable instances (for example, the T instance family) or right-size based on AWS Compute Optimizer recommendations',
      'Move to larger compute-optimized instances',
      'Buy Dedicated Hosts',
      'Add more instances to the fleet',
    ],
    answer: [0],
    explanation:
      'Burstable T-family instances provide a baseline CPU level and earn credits to burst when needed, which suits low average utilization with occasional spikes. Right-sizing removes paid capacity that sits unused.',
  },
];
