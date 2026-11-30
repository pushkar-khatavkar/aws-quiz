/**
 * AWS Certified Cloud Practitioner (CLF-C02) practice questions.
 *
 * Original questions written in the style of the real exam. They are not
 * copied from the real exam (which is covered by the AWS Certification NDA).
 *
 * Schema:
 *   id          unique string
 *   domain      domain id from js/exams.js
 *   question    question stem
 *   options     answer options (4 for single answer, 5+ for multiple response)
 *   answer      indexes of the correct option(s); more than one = multiple response
 *   explanation why the correct answer is right and the others are wrong
 */
window.QUESTION_BANK = window.QUESTION_BANK || {};
window.QUESTION_BANK['CLF-C02'] = [
  // ───────────── Domain 1: Cloud Concepts ─────────────
  {
    id: 'clf-001',
    domain: 1,
    question:
      'A startup wants to avoid buying servers up front. Instead, it wants to pay only for the compute capacity it uses each month. Which advantage of cloud computing does this describe?',
    options: [
      'Increase speed and agility',
      'Trade fixed expense for variable expense',
      'Go global in minutes',
      'Benefit from massive economies of scale',
    ],
    answer: [1],
    explanation:
      'Paying only for what you consume, instead of investing heavily in data centers and servers before you know how you will use them, is "trade fixed expense for variable expense." The other options are also cloud advantages, but they describe faster experimentation, global reach, and lower prices from AWS scale.',
  },
  {
    id: 'clf-002',
    domain: 1,
    question:
      'A retail company buys extra on-premises servers every year to handle holiday traffic. Most of the servers sit idle for the rest of the year. Which advantage of the AWS Cloud addresses this problem?',
    options: [
      'Go global in minutes',
      'Benefit from massive economies of scale',
      'Stop guessing capacity',
      'Trade variable expense for fixed expense',
    ],
    answer: [2],
    explanation:
      'With the cloud you can scale up and down as demand changes, so you no longer over-provision for peaks or run out of capacity. "Trade variable expense for fixed expense" is reversed; the real advantage is trading fixed expense for variable expense.',
  },
  {
    id: 'clf-003',
    domain: 1,
    question:
      'Which pillar of the AWS Well-Architected Framework focuses on a workload performing its intended function correctly and consistently, including recovering from failures?',
    options: ['Performance Efficiency', 'Operational Excellence', 'Reliability', 'Sustainability'],
    answer: [2],
    explanation:
      'The Reliability pillar covers recovering from infrastructure or service disruptions, acquiring resources to meet demand, and mitigating disruptions. Performance Efficiency is about using resources efficiently, Operational Excellence about running and monitoring systems, and Sustainability about minimizing environmental impact.',
  },
  {
    id: 'clf-004',
    domain: 1,
    question:
      'A company wants to reduce the environmental impact of its workloads by maximizing utilization and using managed services. Which AWS Well-Architected Framework pillar does this goal align with?',
    options: ['Cost Optimization', 'Sustainability', 'Reliability', 'Security'],
    answer: [1],
    explanation:
      'The Sustainability pillar focuses on minimizing the environmental impact of running cloud workloads. Its practices include maximizing utilization, using managed services, and reducing the downstream impact of workloads.',
  },
  {
    id: 'clf-005',
    domain: 1,
    question:
      'A company keeps its customer database in its own data center for regulatory reasons but runs its web front end on AWS. Which cloud deployment model is the company using?',
    options: ['Cloud (all-in)', 'On-premises (private cloud)', 'Hybrid', 'Multi-Region'],
    answer: [2],
    explanation:
      'A hybrid deployment connects infrastructure and applications between cloud-based resources and existing resources that are not in the cloud, such as an on-premises data center. Multi-Region is an architecture choice, not a deployment model.',
  },
  {
    id: 'clf-006',
    domain: 1,
    question:
      'A company wants its application to remain available if a single data center fails. What should the company do?',
    options: [
      'Deploy the application on a larger Amazon EC2 instance',
      'Deploy the application across multiple Availability Zones',
      'Deploy the application to multiple edge locations',
      'Store the application code in Amazon S3',
    ],
    answer: [1],
    explanation:
      'Availability Zones are physically separate groups of data centers within a Region, with redundant power and networking. Running across multiple AZs protects against the failure of a single data center. Edge locations are used by services such as Amazon CloudFront and Route 53 to cache content and answer DNS queries; you do not run application servers there.',
  },
  {
    id: 'clf-007',
    domain: 1,
    question:
      'A company is preparing for a large cloud migration. It wants to plan organizational change management and train its staff on cloud skills. Which perspective of the AWS Cloud Adoption Framework (AWS CAF) addresses these needs?',
    options: ['Governance', 'Platform', 'People', 'Operations'],
    answer: [2],
    explanation:
      'The People perspective covers culture, organizational structure, leadership, workforce transformation, and cloud fluency. Governance covers managing and measuring cloud initiatives, Platform covers building the cloud platform, and Operations covers delivering cloud services at the agreed level.',
  },
  {
    id: 'clf-008',
    domain: 1,
    question:
      'A company wants to move an application from on-premises servers to Amazon EC2 without changing the application code or architecture. Which migration strategy is this?',
    options: ['Refactor', 'Replatform', 'Repurchase', 'Rehost'],
    answer: [3],
    explanation:
      'Rehost, often called "lift and shift," moves applications to the cloud without changes. Replatform makes a few cloud optimizations (for example, moving a database to Amazon RDS). Refactor re-architects the application. Repurchase moves to a different product, often SaaS.',
  },
  {
    id: 'clf-009',
    domain: 1,
    question:
      'Why can AWS offer lower variable costs than a company could achieve by running its own data centers?',
    options: [
      'AWS uses only open-source software',
      'AWS benefits from massive economies of scale',
      'AWS requires long-term contracts for all services',
      'AWS shares customer hardware between Regions',
    ],
    answer: [1],
    explanation:
      'Because usage from hundreds of thousands of customers is aggregated, AWS achieves higher economies of scale and passes the savings on as lower pay-as-you-go prices. Most AWS services do not require long-term contracts.',
  },
  {
    id: 'clf-010',
    domain: 1,
    question:
      'Which term describes the ability of a system to automatically add or remove resources so that capacity matches demand at any point in time?',
    options: ['High availability', 'Fault tolerance', 'Elasticity', 'Durability'],
    answer: [2],
    explanation:
      'Elasticity is the ability to acquire resources when you need them and release them when you no longer need them. High availability and fault tolerance are about staying operational during failures. Durability is about not losing data.',
  },
  {
    id: 'clf-011',
    domain: 1,
    question:
      'Which design principles are part of the Cost Optimization pillar of the AWS Well-Architected Framework? (Select TWO.)',
    options: [
      'Adopt a consumption model',
      'Provision for peak capacity at all times',
      'Perform operations as code',
      'Analyze and attribute expenditure',
      'Use a single Availability Zone for all production workloads',
    ],
    answer: [0, 3],
    explanation:
      'Cost Optimization design principles include implementing cloud financial management, adopting a consumption model, measuring overall efficiency, no longer spending money on undifferentiated heavy lifting, and analyzing and attributing expenditure. "Perform operations as code" belongs to Operational Excellence. Provisioning for peak and using a single AZ for production go against Well-Architected guidance.',
  },
  {
    id: 'clf-012',
    domain: 1,
    question:
      'A company wants to deploy its application for customers in Europe and Asia within days, without building data centers in those locations. Which advantage of cloud computing does this represent?',
    options: [
      'Stop spending money running and maintaining data centers',
      'Go global in minutes',
      'Stop guessing capacity',
      'Trade fixed expense for variable expense',
    ],
    answer: [1],
    explanation:
      'AWS Regions around the world let you deploy an application in multiple geographic locations with a few clicks. This provides lower latency for global customers at minimal cost.',
  },
  {
    id: 'clf-013',
    domain: 1,
    question:
      '"Make frequent, small, reversible changes" is a design principle of which AWS Well-Architected Framework pillar?',
    options: ['Operational Excellence', 'Security', 'Performance Efficiency', 'Cost Optimization'],
    answer: [0],
    explanation:
      'Operational Excellence design principles include performing operations as code, making frequent, small, reversible changes, refining operations procedures frequently, anticipating failure, and learning from operational events.',
  },

  // ───────────── Domain 2: Security and Compliance ─────────────
  {
    id: 'clf-101',
    domain: 2,
    question:
      'Under the AWS shared responsibility model, which of the following is the responsibility of AWS?',
    options: [
      'Patching the guest operating system on Amazon EC2 instances',
      'Configuring security groups',
      'Physical security of data centers',
      'Encrypting customer data stored in Amazon S3',
    ],
    answer: [2],
    explanation:
      'AWS is responsible for security "of" the cloud: the hardware, software, networking, and facilities that run AWS services, including physical data center security. Customers are responsible for security "in" the cloud, such as guest OS patching, security group rules, and data encryption choices.',
  },
  {
    id: 'clf-102',
    domain: 2,
    question:
      'A company runs applications on Amazon EC2. Under the AWS shared responsibility model, which tasks are the responsibility of the company? (Select TWO.)',
    options: [
      'Maintaining the hypervisor',
      'Patching the guest operating system',
      'Replacing failed physical hardware',
      'Configuring security group rules',
      'Managing data center environmental controls',
    ],
    answer: [1, 3],
    explanation:
      'Amazon EC2 is an infrastructure (IaaS) service, so the customer manages the guest OS (including updates and patches), the application software, and the security group firewall configuration. AWS manages the hypervisor, physical hardware, and facilities.',
  },
  {
    id: 'clf-103',
    domain: 2,
    question: 'Which practice is a security best practice for the AWS account root user?',
    options: [
      'Create access keys for the root user to use with the AWS CLI',
      'Share the root user credentials with all administrators',
      'Enable MFA and use the root user only for tasks that require it',
      'Use the root user for daily administrative tasks',
    ],
    answer: [2],
    explanation:
      'The root user has unrestricted access to the account. AWS recommends enabling multi-factor authentication (MFA), not creating root access keys, and using the root user only for the few tasks that require it. Use IAM roles or IAM Identity Center users for everyday work.',
  },
  {
    id: 'clf-104',
    domain: 2,
    question:
      'An auditor asks a company for AWS SOC reports and PCI DSS attestation documents. Where can the company download these documents?',
    options: ['AWS Config', 'Amazon Inspector', 'AWS Artifact', 'AWS Trusted Advisor'],
    answer: [2],
    explanation:
      'AWS Artifact is a self-service portal for on-demand access to AWS compliance reports (such as SOC and PCI) and for reviewing and accepting agreements such as a Business Associate Addendum (BAA).',
  },
  {
    id: 'clf-105',
    domain: 2,
    question:
      'Which AWS service is automatically included at no additional cost and protects against common network-layer and transport-layer DDoS attacks?',
    options: ['AWS Shield Advanced', 'AWS Shield Standard', 'Amazon GuardDuty', 'AWS Firewall Manager'],
    answer: [1],
    explanation:
      'AWS Shield Standard is automatically enabled for all AWS customers at no extra cost and defends against the most common layer 3 and layer 4 DDoS attacks. Shield Advanced is a paid service with additional protections, visibility, and access to the AWS Shield Response Team.',
  },
  {
    id: 'clf-106',
    domain: 2,
    question:
      'A company wants to protect its web application from SQL injection and cross-site scripting (XSS) attacks. Which AWS service should it use?',
    options: ['AWS WAF', 'Amazon Macie', 'AWS Shield Standard', 'Amazon Inspector'],
    answer: [0],
    explanation:
      'AWS WAF is a web application firewall that filters HTTP(S) requests with rules, including managed rules for SQL injection and XSS. It can be attached to Amazon CloudFront, Application Load Balancers, Amazon API Gateway, and other resources.',
  },
  {
    id: 'clf-107',
    domain: 2,
    question:
      'Which AWS service continuously monitors AWS CloudTrail events, VPC Flow Logs, and DNS logs to detect malicious activity and unauthorized behavior?',
    options: ['Amazon Inspector', 'Amazon GuardDuty', 'AWS Config', 'Amazon Macie'],
    answer: [1],
    explanation:
      'Amazon GuardDuty is a threat detection service that analyzes sources such as CloudTrail events, VPC Flow Logs, and DNS logs to identify threats like compromised instances or unusual API calls.',
  },
  {
    id: 'clf-108',
    domain: 2,
    question:
      'A company wants automated, continual scanning of its Amazon EC2 instances, container images, and AWS Lambda functions for software vulnerabilities. Which service meets this requirement?',
    options: ['Amazon GuardDuty', 'AWS Security Hub', 'Amazon Inspector', 'AWS Artifact'],
    answer: [2],
    explanation:
      'Amazon Inspector automatically discovers workloads such as EC2 instances, container images in Amazon ECR, and Lambda functions, and scans them for software vulnerabilities and unintended network exposure.',
  },
  {
    id: 'clf-109',
    domain: 2,
    question:
      'A security team needs a record of who made which API calls in the company\'s AWS account, and when. Which AWS service provides this?',
    options: ['Amazon CloudWatch', 'AWS CloudTrail', 'AWS Config', 'AWS X-Ray'],
    answer: [1],
    explanation:
      'AWS CloudTrail records API activity (who, what, when, and from where) for auditing and governance. CloudWatch focuses on metrics, logs, and alarms. AWS Config records resource configuration changes. X-Ray traces application requests.',
  },
  {
    id: 'clf-110',
    domain: 2,
    question:
      'An application running on Amazon EC2 needs to read objects from an Amazon S3 bucket. What is the MOST secure way to grant this access?',
    options: [
      'Store an IAM user\'s access keys in the application code',
      'Attach an IAM role with the required permissions to the EC2 instance',
      'Add an inbound rule to the instance\'s security group for Amazon S3',
      'Make the S3 bucket public',
    ],
    answer: [1],
    explanation:
      'An IAM role attached to the instance (through an instance profile) provides temporary credentials that rotate automatically. Long-term access keys in code can leak. Security groups control network traffic, not API permissions.',
  },
  {
    id: 'clf-111',
    domain: 2,
    question:
      'A company grants each employee only the permissions needed to perform their job. Which security principle is the company following?',
    options: ['Defense in depth', 'Principle of least privilege', 'Separation of duties', 'Encryption by default'],
    answer: [1],
    explanation:
      'The principle of least privilege means granting only the permissions required to perform a task. It is a core IAM best practice.',
  },
  {
    id: 'clf-112',
    domain: 2,
    question:
      'Which AWS service lets a company create and control the cryptographic keys that are used to encrypt data in most AWS services?',
    options: ['AWS Secrets Manager', 'AWS Certificate Manager (ACM)', 'AWS Key Management Service (AWS KMS)', 'AWS IAM Identity Center'],
    answer: [2],
    explanation:
      'AWS KMS creates and manages cryptographic keys and integrates with most AWS services for encryption at rest. Secrets Manager stores secrets such as passwords. ACM manages SSL/TLS certificates.',
  },
  {
    id: 'clf-113',
    domain: 2,
    question:
      'A company needs to find personally identifiable information (PII) stored in its Amazon S3 buckets. Which AWS service should it use?',
    options: ['Amazon Macie', 'Amazon Detective', 'AWS Shield', 'Amazon Inspector'],
    answer: [0],
    explanation:
      'Amazon Macie uses machine learning and pattern matching to discover and help protect sensitive data, such as PII, in Amazon S3.',
  },
  {
    id: 'clf-114',
    domain: 2,
    question:
      'A company wants to store database passwords securely and rotate them automatically. Which AWS service should it use?',
    options: ['AWS Secrets Manager', 'AWS KMS', 'Amazon S3 with versioning', 'AWS Artifact'],
    answer: [0],
    explanation:
      'AWS Secrets Manager stores secrets securely and can rotate them automatically on a schedule, including native rotation for Amazon RDS credentials. KMS manages encryption keys, not application secrets.',
  },
  {
    id: 'clf-115',
    domain: 2,
    question:
      'A company has many AWS accounts. It wants to manage them centrally and use policies to restrict which services can be used in each account. Which service should it use?',
    options: ['AWS Organizations', 'AWS Resource Groups', 'AWS IAM user groups', 'AWS Resource Access Manager'],
    answer: [0],
    explanation:
      'AWS Organizations manages multiple accounts centrally. Service control policies (SCPs) set the maximum available permissions for accounts in the organization. IAM user groups apply only within a single account.',
  },
  {
    id: 'clf-116',
    domain: 2,
    question:
      'A company must track configuration changes to its AWS resources over time and evaluate whether the resources comply with internal rules. Which service should it use?',
    options: ['AWS CloudTrail', 'AWS Config', 'Amazon CloudWatch', 'AWS Trusted Advisor'],
    answer: [1],
    explanation:
      'AWS Config records resource configurations and their changes over time, and AWS Config rules evaluate whether resources comply with desired settings. CloudTrail records API calls rather than resource configuration state.',
  },
  {
    id: 'clf-117',
    domain: 2,
    question:
      'Twenty developers, each with their own IAM user, need the same set of permissions. What is the MOST efficient way to manage their permissions?',
    options: [
      'Attach the same inline policy to each IAM user',
      'Create an IAM user group, attach the policy to the group, and add the users to it',
      'Have all developers share one IAM user',
      'Give all developers the root user credentials',
    ],
    answer: [1],
    explanation:
      'IAM user groups let you attach permissions once and apply them to every user in the group. Shared users and shared root credentials break accountability and violate best practices.',
  },
  {
    id: 'clf-118',
    domain: 2,
    question:
      'Which AWS service gives a central view of security findings from services such as Amazon GuardDuty, Amazon Inspector, and Amazon Macie, and runs automated checks against security best-practice standards?',
    options: ['AWS Security Hub', 'AWS Artifact', 'AWS Audit Manager', 'Amazon Cognito'],
    answer: [0],
    explanation:
      'AWS Security Hub aggregates and prioritizes security findings across AWS services and accounts. It also runs automated checks against standards such as the AWS Foundational Security Best Practices and CIS benchmarks.',
  },
  {
    id: 'clf-119',
    domain: 2,
    question:
      'A company wants to provision free public SSL/TLS certificates for its Application Load Balancer and have them renew automatically. Which service should it use?',
    options: ['AWS KMS', 'AWS Certificate Manager (ACM)', 'AWS Secrets Manager', 'AWS CloudHSM'],
    answer: [1],
    explanation:
      'AWS Certificate Manager provisions public SSL/TLS certificates at no additional cost for use with integrated services such as Elastic Load Balancing and Amazon CloudFront, and renews them automatically.',
  },
  {
    id: 'clf-120',
    domain: 2,
    question:
      'A company wants its employees to sign in once and access multiple AWS accounts and business applications with permissions managed in one place. Which AWS service should it use?',
    options: ['AWS IAM Identity Center', 'Amazon Cognito user pools', 'IAM users in each account', 'AWS Directory Service only'],
    answer: [0],
    explanation:
      'AWS IAM Identity Center (successor to AWS Single Sign-On) is the recommended way to manage workforce access to multiple AWS accounts and applications from one place. Amazon Cognito is designed for customer (end-user) identities in your own apps.',
  },

  // ───────────── Domain 3: Cloud Technology and Services ─────────────
  {
    id: 'clf-201',
    domain: 3,
    question:
      'A company wants to run code in response to events without provisioning or managing servers, and pay only for the compute time used. Which AWS service should it use?',
    options: ['Amazon EC2', 'AWS Lambda', 'Amazon Lightsail', 'AWS Outposts'],
    answer: [1],
    explanation:
      'AWS Lambda is a serverless compute service that runs code in response to events. You are billed for the number of requests and the compute duration. With EC2 and Lightsail you manage server instances.',
  },
  {
    id: 'clf-202',
    domain: 3,
    question:
      'Which AWS service provides highly durable object storage for files such as images, backups, and static website content?',
    options: ['Amazon EBS', 'Amazon EFS', 'Amazon S3', 'Amazon FSx for Lustre'],
    answer: [2],
    explanation:
      'Amazon S3 is object storage designed for 99.999999999% (11 nines) durability. Amazon EBS provides block storage for EC2, Amazon EFS provides shared file storage, and FSx for Lustre is a high-performance file system.',
  },
  {
    id: 'clf-203',
    domain: 3,
    question:
      'A company wants a managed relational database that runs MySQL or PostgreSQL. AWS should handle backups, patching, and hardware provisioning. Which service should the company choose?',
    options: ['Amazon DynamoDB', 'Amazon RDS', 'Amazon Redshift', 'Amazon ElastiCache'],
    answer: [1],
    explanation:
      'Amazon RDS is a managed relational database service that supports engines such as MySQL, PostgreSQL, MariaDB, Oracle, and SQL Server. DynamoDB is NoSQL, Redshift is a data warehouse, and ElastiCache is an in-memory cache.',
  },
  {
    id: 'clf-204',
    domain: 3,
    question:
      'A mobile game needs a fully managed NoSQL key-value database with single-digit millisecond performance at any scale. Which service meets this requirement?',
    options: ['Amazon Aurora', 'Amazon DynamoDB', 'Amazon Neptune', 'Amazon RDS for MySQL'],
    answer: [1],
    explanation:
      'Amazon DynamoDB is a serverless NoSQL key-value and document database that delivers single-digit millisecond performance at any scale. Aurora and RDS are relational. Neptune is a graph database.',
  },
  {
    id: 'clf-205',
    domain: 3,
    question:
      'A company wants to deliver videos and static content to users around the world with low latency by caching content at edge locations. Which service should it use?',
    options: ['Amazon Route 53', 'AWS Direct Connect', 'Amazon CloudFront', 'Elastic Load Balancing'],
    answer: [2],
    explanation:
      'Amazon CloudFront is a content delivery network (CDN) that caches content at edge locations close to users. Route 53 is DNS, Direct Connect is a private network connection, and Elastic Load Balancing distributes traffic within a Region.',
  },
  {
    id: 'clf-206',
    domain: 3,
    question:
      'Which AWS service is a highly available and scalable Domain Name System (DNS) web service?',
    options: ['Amazon Route 53', 'Amazon CloudFront', 'AWS Global Accelerator', 'Amazon VPC'],
    answer: [0],
    explanation:
      'Amazon Route 53 provides DNS, domain registration, and health checking, with routing policies such as latency-based, weighted, and failover routing.',
  },
  {
    id: 'clf-207',
    domain: 3,
    question:
      'A company needs a dedicated private network connection from its on-premises data center to AWS that does not travel over the public internet. Which service should it use?',
    options: ['AWS Site-to-Site VPN', 'AWS Direct Connect', 'VPC peering', 'Amazon CloudFront'],
    answer: [1],
    explanation:
      'AWS Direct Connect provides a dedicated private connection between on-premises networks and AWS. Site-to-Site VPN creates an encrypted tunnel, but it travels over the public internet. VPC peering connects two VPCs.',
  },
  {
    id: 'clf-208',
    domain: 3,
    question:
      'A company wants to define its AWS infrastructure in template files so it can provision the same environment repeatedly. Which service should it use?',
    options: ['AWS CloudFormation', 'AWS Config', 'AWS Systems Manager Patch Manager', 'AWS Trusted Advisor'],
    answer: [0],
    explanation:
      'AWS CloudFormation is an infrastructure as code (IaC) service. It provisions resources from JSON or YAML templates in a predictable, repeatable way.',
  },
  {
    id: 'clf-209',
    domain: 3,
    question:
      'A company wants to collect CPU utilization metrics from its Amazon EC2 instances and receive an alarm when utilization exceeds 80%. Which service should it use?',
    options: ['AWS CloudTrail', 'Amazon CloudWatch', 'AWS X-Ray', 'Amazon Inspector'],
    answer: [1],
    explanation:
      'Amazon CloudWatch collects metrics and logs. CloudWatch alarms can send notifications or take automated actions when a metric crosses a threshold.',
  },
  {
    id: 'clf-210',
    domain: 3,
    question:
      'A company must keep compliance archives for 10 years. The data is almost never accessed, and a retrieval time of up to 12 hours is acceptable. Which storage option has the LOWEST cost?',
    options: [
      'Amazon S3 Standard-Infrequent Access',
      'Amazon S3 Glacier Instant Retrieval',
      'Amazon S3 One Zone-Infrequent Access',
      'Amazon S3 Glacier Deep Archive',
    ],
    answer: [3],
    explanation:
      'S3 Glacier Deep Archive is the lowest-cost S3 storage class. It is designed for long-term retention of rarely accessed data, with standard retrievals completing within 12 hours. The other classes offer millisecond access at a higher storage price.',
  },
  {
    id: 'clf-211',
    domain: 3,
    question: 'Which of the following are serverless AWS services? (Select TWO.)',
    options: [
      'AWS Lambda',
      'Amazon EC2',
      'Amazon DynamoDB',
      'Amazon RDS provisioned DB instances',
      'Amazon EBS',
    ],
    answer: [0, 2],
    explanation:
      'With AWS Lambda and Amazon DynamoDB you do not manage servers or capacity at the instance level, and they scale automatically. EC2 and RDS provisioned instances require you to choose and manage instance sizes. Amazon EBS is block storage attached to EC2 instances.',
  },
  {
    id: 'clf-212',
    domain: 3,
    question:
      'Which AWS service provides block-level storage volumes that can be attached to an Amazon EC2 instance, for example as a boot volume?',
    options: ['Amazon S3', 'Amazon EBS', 'Amazon EFS', 'AWS Storage Gateway'],
    answer: [1],
    explanation:
      'Amazon Elastic Block Store (EBS) provides block storage volumes for EC2 instances, including boot volumes. S3 is object storage, and EFS is a shared file system.',
  },
  {
    id: 'clf-213',
    domain: 3,
    question:
      'Several Linux-based Amazon EC2 instances in different Availability Zones need to read and write the same files at the same time. Which service is the BEST fit?',
    options: ['Amazon EBS', 'Amazon EFS', 'Amazon S3 Glacier Flexible Retrieval', 'EC2 instance store'],
    answer: [1],
    explanation:
      'Amazon Elastic File System (EFS) is a fully managed NFS file system that many Linux instances across multiple AZs can mount at the same time. An EBS volume is normally attached to one instance in a single AZ, and instance store is temporary storage.',
  },
  {
    id: 'clf-214',
    domain: 3,
    question:
      'A company wants to build a generative AI application using foundation models from several AI companies through a single API, without managing any infrastructure. Which AWS service should it use?',
    options: ['Amazon Rekognition', 'Amazon Bedrock', 'Amazon Comprehend', 'Amazon Polly'],
    answer: [1],
    explanation:
      'Amazon Bedrock is a fully managed service that provides access to foundation models from Amazon and leading AI companies through a single API. Rekognition analyzes images and video, Comprehend performs natural language processing, and Polly converts text to speech.',
  },
  {
    id: 'clf-215',
    domain: 3,
    question:
      'A company wants to decouple two application components. Messages must be stored until the consumer component is ready to process them. Which AWS service should it use?',
    options: ['Amazon SNS', 'Amazon SQS', 'Amazon Kinesis Video Streams', 'AWS Step Functions'],
    answer: [1],
    explanation:
      'Amazon Simple Queue Service (SQS) is a managed message queue that stores messages until consumers poll for and process them. Amazon SNS pushes messages to subscribers (pub/sub) and does not keep them for later polling.',
  },
  {
    id: 'clf-216',
    domain: 3,
    question: 'Which statement BEST describes an AWS Availability Zone?',
    options: [
      'A geographic area that contains multiple AWS Regions',
      'One or more discrete data centers with redundant power, networking, and connectivity within an AWS Region',
      'A site that caches content close to users for Amazon CloudFront',
      'A single server rack inside an AWS data center',
    ],
    answer: [1],
    explanation:
      'An Availability Zone is one or more discrete data centers with redundant power, networking, and connectivity in an AWS Region. A Region contains multiple, isolated AZs. Edge locations are used by CloudFront and Route 53.',
  },
  {
    id: 'clf-217',
    domain: 3,
    question:
      'Administrators need to open shell sessions on Amazon EC2 instances without opening inbound SSH ports or managing bastion hosts. Which service should they use?',
    options: [
      'AWS Systems Manager Session Manager',
      'Amazon Inspector',
      'AWS Direct Connect',
      'Amazon CloudWatch Logs',
    ],
    answer: [0],
    explanation:
      'Session Manager, a capability of AWS Systems Manager, provides secure shell access to managed instances with no open inbound ports, bastion hosts, or SSH keys. Session activity can be logged for auditing.',
  },
  {
    id: 'clf-218',
    domain: 3,
    question:
      'A company wants to migrate an on-premises Oracle database to Amazon Aurora with minimal downtime. Which AWS service helps move the data while the source database stays operational?',
    options: ['AWS Database Migration Service (AWS DMS)', 'AWS DataSync', 'AWS Backup', 'Amazon S3 Transfer Acceleration'],
    answer: [0],
    explanation:
      'AWS DMS migrates databases to AWS while the source remains fully operational, which minimizes downtime. It supports both homogeneous and heterogeneous migrations (such as Oracle to Aurora) together with schema conversion tooling.',
  },
  {
    id: 'clf-219',
    domain: 3,
    question:
      'Which service automatically distributes incoming application traffic across multiple targets, such as Amazon EC2 instances, in multiple Availability Zones?',
    options: ['Amazon Route 53', 'Elastic Load Balancing', 'Amazon CloudFront', 'AWS Global Accelerator'],
    answer: [1],
    explanation:
      'Elastic Load Balancing (Application, Network, and Gateway Load Balancers) distributes incoming traffic across targets in multiple AZs and routes traffic only to healthy targets.',
  },
  {
    id: 'clf-220',
    domain: 3,
    question:
      'A company wants the number of Amazon EC2 instances running its application to increase during busy periods and decrease when demand drops. Which feature should it use?',
    options: ['Amazon EC2 Auto Scaling', 'Amazon EC2 Dedicated Hosts', 'EC2 placement groups', 'Elastic IP addresses'],
    answer: [0],
    explanation:
      'Amazon EC2 Auto Scaling adds or removes instances based on demand, schedules, or health. Combined with a load balancer, it helps keep applications available and cost-efficient.',
  },
  {
    id: 'clf-221',
    domain: 3,
    question:
      'A company needs to run complex analytical SQL queries on petabytes of structured data from many business systems. Which AWS service is designed for this?',
    options: ['Amazon Redshift', 'Amazon DynamoDB', 'Amazon ElastiCache', 'Amazon RDS for MariaDB'],
    answer: [0],
    explanation:
      'Amazon Redshift is a fully managed, petabyte-scale cloud data warehouse optimized for analytical (OLAP) queries. RDS and DynamoDB are designed for transactional workloads.',
  },
  {
    id: 'clf-222',
    domain: 3,
    question:
      'A company wants to send email and SMS notifications to many subscribers whenever an important event occurs in its application. Which service should it use?',
    options: ['Amazon SQS', 'Amazon SNS', 'Amazon MQ', 'AWS Glue'],
    answer: [1],
    explanation:
      'Amazon Simple Notification Service (SNS) is a pub/sub messaging service. It pushes messages to multiple subscribers, including email, SMS, HTTP endpoints, SQS queues, and Lambda functions.',
  },
  {
    id: 'clf-223',
    domain: 3,
    question:
      'A developer wants to upload web application code and have AWS automatically handle capacity provisioning, load balancing, auto scaling, and health monitoring. Which service should the developer use?',
    options: ['AWS Elastic Beanstalk', 'Amazon EC2', 'AWS CloudFormation', 'AWS CodeCommit'],
    answer: [0],
    explanation:
      'AWS Elastic Beanstalk deploys and manages web applications. You upload your code, and Beanstalk provisions and manages the underlying resources, such as EC2, Auto Scaling, and load balancers, while still letting you control them.',
  },
  {
    id: 'clf-224',
    domain: 3,
    question:
      'A company needs to run AWS services on premises for low-latency access to on-premises systems, while using the same AWS APIs and tools. Which service meets this need?',
    options: ['AWS Outposts', 'AWS Local Zones', 'AWS Wavelength', 'Amazon WorkSpaces'],
    answer: [0],
    explanation:
      'AWS Outposts brings AWS infrastructure, services, APIs, and tools to customer data centers and on-premises facilities. Local Zones and Wavelength Zones are AWS-operated locations closer to end users or 5G networks.',
  },
  {
    id: 'clf-225',
    domain: 3,
    question:
      'A company wants to automatically identify objects, people, and text in images uploaded by its users, without building machine learning models. Which service should it use?',
    options: ['Amazon Rekognition', 'Amazon Textract', 'Amazon SageMaker AI', 'Amazon Transcribe'],
    answer: [0],
    explanation:
      'Amazon Rekognition is a pre-trained computer vision service for image and video analysis. Textract extracts text and data from documents, SageMaker AI is for building and training your own models, and Transcribe converts speech to text.',
  },

  // ───────────── Domain 4: Billing, Pricing, and Support ─────────────
  {
    id: 'clf-301',
    domain: 4,
    question:
      'A company runs a steady workload on Amazon EC2 24 hours a day that must not be interrupted. It expects to keep doing so for the next 3 years. Which pricing option will provide the LARGEST savings compared to On-Demand?',
    options: ['Spot Instances', 'On-Demand Instances', 'A 3-year Savings Plan', 'Dedicated Hosts billed On-Demand'],
    answer: [2],
    explanation:
      'Savings Plans (and Reserved Instances) give significant discounts in exchange for a 1-year or 3-year commitment, and they suit steady-state usage. Spot Instances are cheaper, but AWS can interrupt them, so they do not fit a workload that must run continuously.',
  },
  {
    id: 'clf-302',
    domain: 4,
    question:
      'A company runs batch image-processing jobs that can be stopped and restarted at any time without problems. Which EC2 purchasing option is the MOST cost-effective?',
    options: ['On-Demand Instances', 'Spot Instances', 'Reserved Instances', 'Dedicated Instances'],
    answer: [1],
    explanation:
      'Spot Instances use spare EC2 capacity at a steep discount compared to On-Demand. AWS can reclaim them with a two-minute warning, so they suit fault-tolerant, flexible workloads such as batch processing.',
  },
  {
    id: 'clf-303',
    domain: 4,
    question:
      'A finance team wants to visualize the company\'s AWS spending over the past months by service and forecast future costs. Which tool should it use?',
    options: ['AWS Pricing Calculator', 'AWS Cost Explorer', 'AWS Budgets', 'AWS Artifact'],
    answer: [1],
    explanation:
      'AWS Cost Explorer lets you visualize, understand, and manage AWS costs and usage over time, including forecasts. AWS Budgets sends alerts against thresholds, and the Pricing Calculator estimates costs before you deploy.',
  },
  {
    id: 'clf-304',
    domain: 4,
    question:
      'A company wants to receive an email alert when its monthly AWS costs are forecast to exceed $5,000. Which service should it use?',
    options: ['AWS Budgets', 'AWS Cost Explorer', 'AWS Trusted Advisor', 'Amazon CloudWatch Logs'],
    answer: [0],
    explanation:
      'AWS Budgets lets you set custom cost and usage budgets and sends alerts when actual or forecasted amounts exceed your thresholds.',
  },
  {
    id: 'clf-305',
    domain: 4,
    question:
      'Before migrating, a company wants to estimate the monthly cost of a planned architecture on AWS. Which tool should it use?',
    options: ['AWS Cost Explorer', 'AWS Pricing Calculator', 'AWS Cost and Usage Report', 'AWS Billing Conductor'],
    answer: [1],
    explanation:
      'AWS Pricing Calculator estimates costs for architectures you have not built yet. Cost Explorer and the Cost and Usage Report analyze costs you have already incurred.',
  },
  {
    id: 'clf-306',
    domain: 4,
    question:
      'Which AWS service inspects an AWS environment and gives recommendations in categories such as cost optimization, security, fault tolerance, performance, and service limits?',
    options: ['AWS Trusted Advisor', 'AWS Config', 'Amazon Inspector', 'AWS Health Dashboard'],
    answer: [0],
    explanation:
      'AWS Trusted Advisor evaluates your account against best practices and gives recommendations, such as finding idle resources or open security group ports. The checks available depend on your AWS Support plan.',
  },
  {
    id: 'clf-307',
    domain: 4,
    question:
      'A company has several AWS accounts and wants to combine their usage to qualify for volume pricing discounts and receive a single bill. Which feature should it use?',
    options: [
      'Consolidated billing in AWS Organizations',
      'AWS Cost and Usage Report',
      'Cost allocation tags',
      'AWS Marketplace private offers',
    ],
    answer: [0],
    explanation:
      'Consolidated billing in AWS Organizations gives one bill for all member accounts and combines their usage, so the organization can reach volume pricing tiers sooner.',
  },
  {
    id: 'clf-308',
    domain: 4,
    question: 'Which of the following are offered at no additional charge? (Select TWO.)',
    options: [
      'Inbound data transfer from the internet into AWS',
      'Outbound data transfer from Amazon EC2 to the internet',
      'AWS Identity and Access Management (IAM)',
      'Amazon EBS storage',
      'NAT gateway data processing',
    ],
    answer: [0, 2],
    explanation:
      'Data transfer into AWS from the internet is generally free, and IAM has no charge. Outbound data transfer to the internet, EBS storage, and NAT gateway hours and data processing are all billed.',
  },
  {
    id: 'clf-309',
    domain: 4,
    question:
      'A company wants to see its AWS costs broken down by department in AWS Cost Explorer. What should it do?',
    options: [
      'Create a separate VPC for each department',
      'Apply and activate cost allocation tags such as "Department"',
      'Use AWS Pricing Calculator for each department',
      'Enable AWS CloudTrail in every Region',
    ],
    answer: [1],
    explanation:
      'Cost allocation tags label resources with key-value pairs. After you activate them in the Billing console, you can filter and group costs by those tags in Cost Explorer and cost reports.',
  },
  {
    id: 'clf-310',
    domain: 4,
    question:
      'A company is testing a new application for a few weeks. The workload is unpredictable and must not be interrupted. Which EC2 purchasing option is the BEST fit?',
    options: ['Spot Instances', 'On-Demand Instances', '3-year Reserved Instances', 'Dedicated Hosts with a 3-year reservation'],
    answer: [1],
    explanation:
      'On-Demand Instances have no long-term commitment and are not interrupted by AWS. That suits short-term, unpredictable workloads. Spot can be interrupted, and 3-year commitments do not fit a few-week test.',
  },
  {
    id: 'clf-311',
    domain: 4,
    question:
      'A company wants to find, buy, and deploy third-party software, such as a firewall appliance, that runs on AWS, with billing through its AWS bill. Where should it look?',
    options: ['AWS Marketplace', 'AWS Artifact', 'AWS Partner Network directory only', 'AWS Service Catalog'],
    answer: [0],
    explanation:
      'AWS Marketplace is a digital catalog of third-party software, data, and services that you can buy and deploy on AWS, with charges appearing on your AWS bill. AWS Service Catalog is for products your own organization approves.',
  },
  {
    id: 'clf-312',
    domain: 4,
    question:
      'A company wants to bring its existing per-socket software licenses to AWS and needs visibility into the physical server\'s sockets and cores. Which EC2 option should it use?',
    options: ['Dedicated Hosts', 'Spot Instances', 'Shared tenancy On-Demand Instances', 'Savings Plans on shared tenancy'],
    answer: [0],
    explanation:
      'EC2 Dedicated Hosts are physical servers dedicated to you, with visibility into sockets and cores. That helps you use existing server-bound software licenses (BYOL) and meet compliance requirements.',
  },
];
