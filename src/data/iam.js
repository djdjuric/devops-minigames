const EVAL = "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html";
const ELEMENTS = "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements.html";
const BOUNDARY = "https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html";
const S3_ACTIONS = "https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-with-s3-actions.html";
const OPERATORS = "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_condition_operators.html";
const GLOBAL_KEYS = "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_condition-keys.html";
const NOT_ACTION = "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_notaction.html";
const RESOURCE = "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_resource.html";

const allow = (Action, Resource, extra = {}) => ({ Effect: "Allow", Action, Resource, ...extra });
const deny = (Action, Resource, extra = {}) => ({ Effect: "Deny", Action, Resource, ...extra });
const policy = (...Statement) => ({ Version: "2012-10-17", Statement });

export const iamScenarios = [
  {
    policies: [policy(allow("s3:GetObject", "arn:aws:s3:::my-bucket/*"))],
    request: { action: "s3:GetObject", resource: "arn:aws:s3:::my-bucket/report.csv" },
    answer: "Allow",
    explain: "The action and the object ARN both match the Allow statement, and nothing denies it.",
    doc: EVAL,
  },
  {
    policies: [policy(allow("s3:*", "*"), deny("s3:DeleteObject", "*"))],
    request: { action: "s3:DeleteObject", resource: "arn:aws:s3:::my-bucket/old.log" },
    answer: "Deny",
    explain: "An explicit Deny always wins over any Allow, no matter how broad the Allow is.",
    doc: EVAL,
  },
  {
    policies: [policy(allow("s3:GetObject", "arn:aws:s3:::my-bucket/*"))],
    request: { action: "s3:PutObject", resource: "arn:aws:s3:::my-bucket/new.txt" },
    answer: "Deny",
    explain: "Requests are denied by default. Nothing allows s3:PutObject, so it is an implicit deny.",
    doc: EVAL,
  },
  {
    policies: [policy(allow("s3:ListBucket", "arn:aws:s3:::my-bucket/*"))],
    request: { action: "s3:ListBucket", resource: "arn:aws:s3:::my-bucket" },
    answer: "Deny",
    explain:
      "s3:ListBucket applies to the bucket ARN (arn:aws:s3:::my-bucket), not to objects (my-bucket/*). The resource does not match.",
    doc: S3_ACTIONS,
  },
  {
    policies: [
      policy(
        allow("ec2:StartInstances", "*", {
          Condition: { StringEquals: { "aws:RequestedRegion": "eu-west-1" } },
        }),
      ),
    ],
    request: {
      action: "ec2:StartInstances",
      resource: "arn:aws:ec2:us-east-1:111122223333:instance/i-0abc",
      context: { "aws:RequestedRegion": "us-east-1" },
    },
    answer: "Deny",
    explain: "The condition requires eu-west-1 but the request targets us-east-1, so the Allow does not apply.",
    doc: ELEMENTS,
  },
  {
    policies: [
      policy(
        allow("*", "*"),
        deny("iam:*", "*", { Condition: { BoolIfExists: { "aws:MultiFactorAuthPresent": "false" } } }),
      ),
    ],
    request: {
      action: "iam:CreateUser",
      resource: "*",
      context: "Signed with long-term access keys (the MFA key is absent from the request)",
    },
    answer: "Deny",
    explain:
      "BoolIfExists also matches when the key is missing. Without MFA the Deny applies, and it overrides the Allow.",
    doc: OPERATORS,
  },
  {
    policies: [policy(allow("dynamodb:GetItem", "arn:aws:dynamodb:eu-west-1:111122223333:table/Orders"))],
    request: { action: "dynamodb:GetItem", resource: "arn:aws:dynamodb:eu-west-1:111122223333:table/Customers" },
    answer: "Deny",
    explain: "The policy only covers the Orders table. Customers is a different resource, so it is denied by default.",
    doc: EVAL,
  },
  {
    policies: [policy(allow("s3:Get*", "arn:aws:s3:::my-bucket/*"))],
    request: { action: "s3:GetObjectAcl", resource: "arn:aws:s3:::my-bucket/photo.png" },
    answer: "Allow",
    explain: "s3:Get* is a wildcard that matches s3:GetObjectAcl, and the object ARN matches my-bucket/*.",
    doc: ELEMENTS,
  },
  {
    policies: [policy({ Effect: "Allow", NotAction: "iam:*", Resource: "*" })],
    request: { action: "iam:CreateUser", resource: "*" },
    answer: "Deny",
    explain:
      "NotAction with Allow grants everything except the listed actions. iam:CreateUser is excluded, so nothing allows it.",
    doc: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_notaction.html",
  },
  {
    policies: [
      { label: "Identity policy", ...policy(allow("ec2:RunInstances", "*")) },
      { label: "Permissions boundary", ...policy(allow("s3:*", "*")) },
    ],
    request: { action: "ec2:RunInstances", resource: "*" },
    answer: "Deny",
    explain:
      "The effective permissions are the intersection of the identity policy and the permissions boundary. The boundary does not allow EC2.",
    doc: BOUNDARY,
  },
  {
    policies: [
      policy(
        allow("s3:GetObject", "arn:aws:s3:::reports/*", {
          Condition: { IpAddress: { "aws:SourceIp": "203.0.113.0/24" } },
        }),
      ),
    ],
    request: {
      action: "s3:GetObject",
      resource: "arn:aws:s3:::reports/q1.pdf",
      context: { "aws:SourceIp": "198.51.100.7" },
    },
    answer: "Deny",
    explain:
      "The Allow only applies to requests from 203.0.113.0/24. 198.51.100.7 is outside that range, so nothing allows the request and it is implicitly denied.",
    doc: GLOBAL_KEYS,
  },
  {
    policies: [
      policy(
        allow("ec2:StopInstances", "*", {
          Condition: { StringEquals: { "aws:ResourceTag/team": "payments" } },
        }),
      ),
    ],
    request: {
      action: "ec2:StopInstances",
      resource: "arn:aws:ec2:eu-west-1:111122223333:instance/i-0pay",
      context: { "aws:ResourceTag/team": "payments" },
    },
    answer: "Allow",
    explain:
      "The instance carries the tag team=payments, so the StringEquals condition is true and the Allow applies. This is how tag-based (ABAC) access works.",
    doc: GLOBAL_KEYS,
  },
  {
    policies: [
      policy(
        allow("*", "*"),
        {
          Effect: "Deny",
          NotAction: ["iam:*", "sts:*"],
          Resource: "*",
          Condition: { StringNotEquals: { "aws:RequestedRegion": "eu-west-1" } },
        },
      ),
    ],
    request: {
      action: "ec2:RunInstances",
      resource: "*",
      context: { "aws:RequestedRegion": "us-east-1" },
    },
    answer: "Deny",
    explain:
      "A Deny with NotAction denies every action except the listed ones. ec2:RunInstances is not excluded and the region is not eu-west-1, so the explicit Deny wins over the Allow.",
    doc: NOT_ACTION,
  },
  {
    policies: [
      policy(
        allow("*", "*"),
        {
          Effect: "Deny",
          NotAction: ["iam:*", "sts:*"],
          Resource: "*",
          Condition: { StringNotEquals: { "aws:RequestedRegion": "eu-west-1" } },
        },
      ),
    ],
    request: {
      action: "iam:ListUsers",
      resource: "*",
      context: { "aws:RequestedRegion": "us-east-1" },
    },
    answer: "Allow",
    explain:
      "iam:ListUsers matches iam:*, which the Deny excludes through NotAction, so the Deny does not apply. The Allow on * grants it. This exception keeps global services usable under a region lock.",
    doc: NOT_ACTION,
  },
  {
    policies: [policy(allow("s3:PutObject", "arn:aws:s3:::logs-bucket/app/*"))],
    request: { action: "s3:PutObject", resource: "arn:aws:s3:::logs-bucket/app/2025/03/04/run.log" },
    answer: "Allow",
    explain: "In a Resource ARN, * matches any characters, including slashes. app/* covers every key under the app/ prefix, however deep.",
    doc: RESOURCE,
  },
  {
    policies: [policy(allow("s3:GetObject", "arn:aws:s3:::prod-*/*"))],
    request: { action: "s3:GetObject", resource: "arn:aws:s3:::staging-data/export.csv" },
    answer: "Deny",
    explain: "prod-* only matches bucket names that start with prod-. staging-data does not match, so the request is implicitly denied.",
    doc: RESOURCE,
  },
  {
    policies: [
      { label: "Identity policy", ...policy(allow("s3:GetObject", "*")) },
      { label: "Permissions boundary", ...policy(allow("s3:*", "*")) },
    ],
    request: { action: "s3:GetObject", resource: "arn:aws:s3:::assets/logo.svg" },
    answer: "Allow",
    explain: "Both the identity policy and the permissions boundary allow s3:GetObject, so it is inside the intersection and allowed.",
    doc: BOUNDARY,
  },
  {
    policies: [
      { label: "Identity policy", ...policy(allow("s3:*", "*")) },
      { label: "Permissions boundary", ...policy(allow(["s3:GetObject", "s3:ListBucket"], "*")) },
    ],
    request: { action: "s3:DeleteObject", resource: "arn:aws:s3:::assets/logo.svg" },
    answer: "Deny",
    explain:
      "The identity policy allows every S3 action, but the boundary caps the user at GetObject and ListBucket. DeleteObject is outside the boundary, so it is denied.",
    doc: BOUNDARY,
  },
  {
    policies: [
      policy(
        allow("s3:GetObject", "arn:aws:s3:::invoices/*"),
        deny("s3:*", ["arn:aws:s3:::invoices", "arn:aws:s3:::invoices/*"], {
          Condition: { Bool: { "aws:SecureTransport": "false" } },
        }),
      ),
    ],
    request: {
      action: "s3:GetObject",
      resource: "arn:aws:s3:::invoices/2025-03.pdf",
      context: { "aws:SecureTransport": "true" },
    },
    answer: "Allow",
    explain:
      "The Deny only applies when aws:SecureTransport is false. This request uses HTTPS, so the condition is not met and the Allow grants it.",
    doc: OPERATORS,
  },
];
