export const incidents = [
  {
    id: "alb-502",
    title: "502s behind the load balancer",
    topic: "AWS",
    intro: "Pager goes off. Users report errors on the checkout page. Traffic goes through an Application Load Balancer.",
    doc: "https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html",
    steps: [
      {
        prompt: "What do you check first?",
        logs: ["ALB metrics: HTTPCode_ELB_502_Count rising", "HealthyHostCount: 0 / 3"],
        options: [
          { text: "Restart the load balancer", good: false, why: "The ALB is working. It reports that it has no healthy targets." },
          { text: "Open the target group and read the health check failure reasons", good: true, why: "Zero healthy hosts points at the targets or the health check, and the console shows the exact reason." },
          { text: "Scale the Auto Scaling group to 10 instances", good: false, why: "More instances that fail the same health check will not help." },
        ],
      },
      {
        prompt: "The target group says: 'Health checks failed with these codes: [404]'. What is the likely cause?",
        logs: ["Health check path: /healthz", "App routes: /, /api/v1/orders, /api/v1/health"],
        options: [
          { text: "The health check path does not exist in the app after the last deploy", good: true, why: "A 404 means the app answered, but not on the configured path." },
          { text: "The security group blocks the ALB from reaching the targets", good: false, why: "A blocked port causes a timeout, not an HTTP 404 response." },
          { text: "The TLS certificate expired", good: false, why: "That would show as a connection or handshake error, not a 404." },
        ],
      },
      {
        prompt: "What is the cleanest fix?",
        logs: ["Rollback is possible but the new release has a required DB migration"],
        options: [
          { text: "Change the target group health check path to /api/v1/health", good: true, why: "It is a small, low-risk config change and the targets recover on the next successful checks." },
          { text: "Disable health checks on the target group", good: false, why: "Health checks cannot be disabled on an ALB target group, and hiding failures is not a fix." },
          { text: "Point DNS directly at one instance", good: false, why: "It bypasses the load balancer and creates a single point of failure." },
        ],
      },
    ],
  },
  {
    id: "k8s-oom",
    title: "CrashLoopBackOff at 3 a.m.",
    topic: "Kubernetes",
    intro: "A deployment in production keeps restarting. kubectl get pods shows CrashLoopBackOff.",
    doc: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/",
    steps: [
      {
        prompt: "Which command gives you the most useful first clue?",
        logs: ["NAME            READY  STATUS             RESTARTS", "api-6d9f7-x2k8p  0/1    CrashLoopBackOff   14"],
        options: [
          { text: "kubectl describe pod api-6d9f7-x2k8p", good: true, why: "describe shows the last state, exit code, reason and events in one place." },
          { text: "kubectl delete pod api-6d9f7-x2k8p", good: false, why: "The Deployment would recreate it with the same problem and you would lose evidence." },
          { text: "kubectl scale deployment api --replicas=0", good: false, why: "This causes an outage without telling you anything." },
        ],
      },
      {
        prompt: "describe shows: Last State: Terminated, Reason: OOMKilled, Exit Code: 137. What does it mean?",
        logs: ["Limits: memory 128Mi", "Requests: memory 64Mi"],
        options: [
          { text: "The container used more memory than its limit and the kernel killed it", good: true, why: "OOMKilled with exit code 137 means SIGKILL from the out-of-memory killer at the cgroup limit." },
          { text: "The node ran out of disk", good: false, why: "Disk pressure leads to evictions, not OOMKilled." },
          { text: "The liveness probe failed", good: false, why: "A failed probe gives a restart with a probe failure event, not OOMKilled." },
        ],
      },
      {
        prompt: "What do you do?",
        logs: ["Grafana: steady memory use of about 300Mi after startup"],
        options: [
          { text: "Raise the memory limit above the observed use, for example 512Mi, and roll out", good: true, why: "Set limits from measured use with some headroom, then watch it." },
          { text: "Remove the resources section entirely", good: false, why: "Pods without limits can starve neighbours and are the first to hit node-level OOM." },
          { text: "Set restartPolicy to Never", good: false, why: "That stops the retries but leaves the service down." },
        ],
      },
    ],
  },
  {
    id: "git-secret",
    title: "A secret in a public repo",
    topic: "Git",
    intro: "A teammate pushed a commit containing an AWS access key to a public GitHub repository 10 minutes ago.",
    doc: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository",
    steps: [
      {
        prompt: "What is the first thing you do?",
        logs: ["Commit a1b2c3d adds .env with AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY", "Repository visibility: public"],
        options: [
          { text: "Revoke or deactivate the access key in IAM", good: true, why: "Assume it is already compromised. Bots scrape public repos within minutes." },
          { text: "Force-push to remove the commit and carry on", good: false, why: "Rewriting history does not undo exposure. The key was already copied, and cached views and forks remain." },
          { text: "Make the repository private and wait", good: false, why: "It helps a bit but the key may already be harvested." },
        ],
      },
      {
        prompt: "The key is revoked. What next?",
        logs: [],
        options: [
          { text: "Check CloudTrail for activity by that key and look for unexpected resources", good: true, why: "You need to know whether it was abused before it was revoked." },
          { text: "Nothing, the key is dead", good: false, why: "Anything created with the key, such as new users or instances, may persist." },
          { text: "Delete the whole AWS account", good: false, why: "That is out of proportion and destroys your own resources." },
        ],
      },
      {
        prompt: "How do you stop this happening again?",
        logs: [],
        options: [
          { text: "Add .env to .gitignore, enable secret scanning and push protection, use OIDC or a secrets manager", good: true, why: "Layered prevention: ignore rules, automated detection and no long-lived keys." },
          { text: "Ask people to be more careful", good: false, why: "Human attention does not scale. Use automated guardrails." },
          { text: "Rename the file to something less obvious", good: false, why: "Scanners look at content, not file names." },
        ],
      },
    ],
  },
  {
    id: "linux-disk",
    title: "The disk that is full but not full",
    topic: "Linux",
    intro: "An app server throws 'No space left on device' when writing files.",
    doc: "https://man7.org/linux/man-pages/man1/df.1.html",
    steps: [
      {
        prompt: "What do you run first?",
        logs: [],
        options: [
          { text: "df -h and df -i", good: true, why: "Check both blocks and inodes. Either one can run out." },
          { text: "rm -rf /var/*", good: false, why: "Destructive and will probably take the system down." },
          { text: "reboot", good: false, why: "A reboot does not free space and hides the cause." },
        ],
      },
      {
        prompt: "df -h shows 40% used but df -i shows 100% inodes used on /var. Likely cause?",
        logs: ["Filesystem  Inodes  IUsed  IFree  IUse%", "/dev/xvda1  655360  655360  0      100%"],
        options: [
          { text: "Millions of tiny files, such as session or cache files, exhausted the inodes", good: true, why: "Each file uses an inode no matter how small it is." },
          { text: "A single huge log file", good: false, why: "A huge file would fill blocks, not inodes." },
          { text: "A bad disk", good: false, why: "Nothing here points to hardware failure." },
        ],
      },
      {
        prompt: "How do you find where the files are?",
        logs: [],
        options: [
          { text: "Count entries per directory, for example: for d in /var/*; do echo $d $(find $d -xdev | wc -l); done", good: true, why: "It narrows down the directory with the most entries so you can clean up safely and add rotation." },
          { text: "Run du -sh /var", good: false, why: "du measures bytes used, but the problem here is the number of files." },
          { text: "Resize the volume to make more space", good: false, why: "It does not remove the cause, and the files will keep piling up." },
        ],
      },
    ],
  },
  {
    id: "rds-connections",
    title: "Too many connections",
    topic: "AWS",
    intro: "A traffic spike hits the orders API, which runs on Lambda in front of an RDS for PostgreSQL database. Requests start failing with 500 errors.",
    doc: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html",
    steps: [
      {
        prompt: "The function logs say 'FATAL: sorry, too many clients already'. What do you check first?",
        logs: ["FATAL: sorry, too many clients already", "Lambda ConcurrentExecutions: 950"],
        options: [
          { text: "Compare the DatabaseConnections metric with max_connections and find out who opens them", good: true, why: "The error says the database refused a new connection. The connection count shows how close you are to the limit and who is using it." },
          { text: "Reboot the database instance", good: false, why: "A reboot drops every connection and causes a full outage, and the clients reconnect to the same limit seconds later." },
          { text: "Increase the allocated storage", good: false, why: "Storage has nothing to do with the number of client connections." },
        ],
      },
      {
        prompt: "DatabaseConnections is 498 of 500, and every Lambda execution opens its own connection. What is the root cause?",
        logs: ["DatabaseConnections: 498", "max_connections: 500", "Connections opened per invocation: 1"],
        options: [
          { text: "Connections grow with Lambda concurrency because nothing pools or shares them", good: true, why: "Each concurrent execution holds a connection, so 950 executions need more connections than the database allows." },
          { text: "The security group blocks new connections", good: false, why: "A blocked port causes timeouts. Here the database answered and refused the client." },
          { text: "The database ran out of disk space", good: false, why: "Full storage produces write errors, not a too many clients error." },
        ],
      },
      {
        prompt: "What is the lasting fix?",
        logs: ["Peak concurrency next month: about 2,000"],
        options: [
          { text: "Put RDS Proxy in front of the database and point the function at the proxy endpoint", good: true, why: "RDS Proxy pools and reuses connections, so thousands of executions share a small number of database connections." },
          { text: "Raise max_connections to 20,000", good: false, why: "Every connection costs memory on the database. A huge limit moves the failure from refused connections to an overloaded instance." },
          { text: "Turn off retries in the function", good: false, why: "Fewer retries hide some errors but do not reduce the connections each execution opens." },
        ],
      },
    ],
  },
  {
    id: "tls-expired",
    title: "The certificate nobody renewed",
    topic: "AWS",
    intro: "At 00:00 UTC the synthetic checks for api.example.com turn red. Browsers show a certificate error and the mobile app cannot log in.",
    doc: "https://docs.aws.amazon.com/acm/latest/userguide/managed-renewal.html",
    steps: [
      {
        prompt: "Browsers report NET::ERR_CERT_DATE_INVALID. What do you check first?",
        logs: ["Synthetic check: TLS handshake failed", "Started: 00:00 UTC"],
        options: [
          { text: "Read the validity dates of the served certificate, for example with openssl s_client", good: true, why: "The error names the date, so the certificate's notAfter date confirms or rules out an expiry in seconds." },
          { text: "Restart the web servers", good: false, why: "The servers keep presenting the same certificate after a restart." },
          { text: "Ask users to check their device clocks", good: false, why: "Every user fails at the same moment, which points at the server side, not at many wrong clocks." },
        ],
      },
      {
        prompt: "The certificate expired at midnight. It was imported into ACM two years ago. Why did it not renew?",
        logs: ["ACM certificate type: IMPORTED", "RenewalEligibility: INELIGIBLE"],
        options: [
          { text: "ACM does not renew imported certificates. Only certificates issued by ACM renew automatically", good: true, why: "Imported certificates must be renewed with the issuing CA and imported again by you." },
          { text: "ACM renews certificates only once a year, in January", good: false, why: "There is no fixed renewal month. Eligible ACM certificates renew ahead of their expiry." },
          { text: "The load balancer cached an older certificate", good: false, why: "The load balancer serves the certificate attached to the listener, and that certificate is the one that expired." },
        ],
      },
      {
        prompt: "Service is restored with a new certificate. How do you stop this happening again?",
        logs: [],
        options: [
          { text: "Issue the certificate from ACM with DNS validation, attach it to the listener, and alarm on DaysToExpiry", good: true, why: "ACM-issued certificates with DNS validation renew without manual work, and the alarm catches any certificate that does not." },
          { text: "Import a certificate valid for 10 years", good: false, why: "Public CAs no longer issue certificates valid for more than about 13 months, and a manual process will be forgotten again." },
          { text: "Serve plain HTTP as a fallback when TLS fails", good: false, why: "That sends credentials in clear text and teaches clients to accept downgrades." },
        ],
      },
    ],
  },
  {
    id: "dns-ttl",
    title: "Half the users still hit the old server",
    topic: "AWS",
    intro: "Twenty minutes ago you pointed api.example.com in Route 53 from an old server to a new load balancer. Some users still reach the old server.",
    doc: "https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-values-basic.html#rrsets-values-basic-ttl",
    steps: [
      {
        prompt: "The new record is correct in Route 53. What do you check?",
        logs: ["New record: api.example.com A ALIAS new-alb", "Old record: A 198.51.100.10, TTL 86400"],
        options: [
          { text: "The TTL of the old record, because resolvers may cache it for that long", good: true, why: "Resolvers keep a cached answer until its TTL runs out, regardless of what you change in the hosted zone." },
          { text: "Whether Route 53 is down", good: false, why: "Route 53 already returns the new answer to fresh lookups. The old answers come from caches." },
          { text: "The security group of the new load balancer", good: false, why: "The affected users never reach the new load balancer, so its rules cannot explain it." },
        ],
      },
      {
        prompt: "The old record had a TTL of 86400 seconds. What does that mean for the cutover?",
        logs: ["86400 s = 24 h"],
        options: [
          { text: "Resolvers that cached the old answer can keep using it for up to 24 hours", good: true, why: "TTL tells resolvers how long they may reuse an answer without asking again." },
          { text: "The record changes after 86400 requests", good: false, why: "TTL is a time in seconds, not a request count." },
          { text: "Route 53 waits 24 hours before it applies a change", good: false, why: "Route 53 applies changes within about a minute. The delay comes from caches outside Route 53." },
        ],
      },
      {
        prompt: "What do you do now, and next time?",
        logs: [],
        options: [
          { text: "Keep the old server serving until the old TTL has passed, and lower the TTL to 60 seconds a day before future cutovers", good: true, why: "Users on cached answers keep working, and a short TTL set in advance makes the next switch take effect within minutes." },
          { text: "Shut down the old server to force clients over", good: false, why: "Clients with the cached address get errors for the rest of the TTL. Shutting it down causes an outage." },
          { text: "Delete and recreate the record", good: false, why: "Recreating the record does not clear caches in resolvers you do not control." },
        ],
      },
    ],
  },
  {
    id: "tf-destroy",
    title: "The apply that replaced production",
    topic: "IaC",
    intro: "A Terraform pipeline applied a refactoring change. Minutes later the orders service cannot find its tables.",
    doc: "https://developer.hashicorp.com/terraform/language/modules/develop/refactoring",
    steps: [
      {
        prompt: "The apply log shows the production database was destroyed and created again. What do you do first?",
        logs: ["aws_db_instance.main: Destroying... [id=prod-db]", "aws_db_instance.primary: Creation complete", "Final snapshot: prod-db-final-0304"],
        options: [
          { text: "Pause the pipeline and restore the data from the final snapshot", good: true, why: "Stop more automated changes first, then recover the data. The final snapshot holds the state from just before the deletion." },
          { text: "Run terraform apply again to see whether it fixes itself", good: false, why: "Another apply only converges on the same configuration that caused the replacement." },
          { text: "Delete the state file and start over", good: false, why: "Without state Terraform loses track of every resource and the next plan tries to create everything again." },
        ],
      },
      {
        prompt: "The plan said: aws_db_instance.main will be destroyed, aws_db_instance.primary will be created. Why?",
        logs: ["- aws_db_instance.main will be destroyed", "+ aws_db_instance.primary will be created", "Plan: 1 to add, 0 to change, 1 to destroy."],
        options: [
          { text: "The resource was renamed in code without a moved block, so Terraform saw one resource removed and a new one added", good: true, why: "Terraform tracks resources by address. A new address with no moved block looks like a delete plus a create." },
          { text: "Terraform always recreates databases on apply", good: false, why: "Terraform updates resources in place unless the address changes or a changed argument forces replacement." },
          { text: "The AWS provider deleted it at random", good: false, why: "The plan predicted the destroy exactly, so the cause is in the configuration change." },
        ],
      },
      {
        prompt: "How do you prevent this from happening again?",
        logs: [],
        options: [
          { text: "Use moved blocks for renames, add prevent_destroy and deletion_protection, and require a reviewed plan before apply", good: true, why: "Each layer stops a different mistake: moved keeps the address mapping, the guards block deletion, and review catches a destroy in the plan." },
          { text: "Apply less often", good: false, why: "Fewer applies do not make any single apply safer." },
          { text: "Stop managing databases with Terraform", good: false, why: "Manual changes lose review and history. The fix is guardrails, not dropping the tool." },
        ],
      },
    ],
  },
];
