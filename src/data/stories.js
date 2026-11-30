// CloudDuck's on-call stories. Fictional, but every moral is a real practice
// and links to official documentation.
export const stories = [
  {
    id: "friday-recreate",
    title: "The Friday Recreate",
    topics: ["k8s", "Kubernetes", "SRE", "rolling deployments"],
    pages: [
      "It was 16:55 on a Friday. A team wanted their new release out before the weekend, so someone switched the Deployment strategy to Recreate because it was faster.",
      "Every old Pod stopped at once. The new image needed forty seconds to warm its cache. For forty seconds the Service had zero Ready endpoints and the status page turned red.",
      "Nobody was fired. They added a readiness probe, went back to RollingUpdate with maxUnavailable set to 0, and practised a rollback on staging the next Monday.",
    ],
    moral: "Fast is not the same as safe. A rolling update with readiness checks keeps users served while Pods change.",
    doc: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#strategy",
  },
  {
    id: "selector-typo",
    title: "The Service That Loved Nobody",
    topics: ["k8s", "Kubernetes", "load balancing", "Services"],
    pages: [
      "A Service once selected Pods with the label app: chekout. The Pods were labelled app: checkout. Every Pod was Ready, and every request was a 503.",
      "The on-call engineer stared at healthy Pods for twenty minutes. Then they ran kubectl get endpoints and saw an empty list.",
      "One missing letter. Since then the team checks endpoints first whenever the load balancer says it has no targets.",
    ],
    moral: "Ready Pods do not receive traffic unless a Service selector matches their labels. Check the endpoints.",
    doc: "https://kubernetes.io/docs/concepts/services-networking/service/",
  },
  {
    id: "env-var",
    title: "The Container That Kept Leaving",
    topics: ["shell", "Docker", "Linux", "Logs"],
    pages: [
      "A container started, printed three lines, and exited. The engineer restarted it eleven times. It left eleven times.",
      "On the twelfth try they read docker logs. The second line said DATABASE_URL is not set.",
      "They recreated the container with -e DATABASE_URL and it stayed. The eleven restarts are still in the incident notes as a lesson.",
    ],
    moral: "Read the logs before you restart. The answer is usually already printed.",
    doc: "https://docs.docker.com/reference/cli/docker/container/logs/",
  },
  {
    id: "oom",
    title: "Exit Code 137",
    topics: ["shell", "Docker", "K8s", "CrashLoopBackOff"],
    pages: [
      "Every night at 02:00 a worker container died with exit code 137. The team blamed the network, then the database, then the moon.",
      "137 is 128 plus 9. Signal 9 is SIGKILL, and the kernel sends it when a process crosses its memory limit.",
      "The nightly batch loaded a file that had grown to 900 MB. The limit was 512 MB. They streamed the file instead of loading it whole.",
    ],
    moral: "Exit code 137 usually means the out-of-memory killer. Check limits and actual usage before blaming the network.",
    doc: "https://kubernetes.io/docs/tasks/configure-pod-container/assign-memory-resource/",
  },
  {
    id: "ssh-world",
    title: "Port 22 and the Whole Internet",
    topics: ["sg", "AWS", "Networking", "least privilege"],
    pages: [
      "A bastion host had SSH open to 0.0.0.0/0 for one quick test. The test finished. The rule stayed for eight months.",
      "The auth log grew by four thousand failed logins a day. One weak password away from a very long week.",
      "An audit found it. The team removed the rule and moved to Session Manager, so port 22 no longer needed to be open at all.",
    ],
    moral: "Temporary rules become permanent. Restrict sources to /32 or remove management ports entirely.",
    doc: "https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html",
  },
  {
    id: "explicit-deny",
    title: "The Admin Who Could Not Delete",
    topics: ["iam", "AWS", "policy evaluation"],
    pages: [
      "An engineer with AdministratorAccess tried to delete an old S3 bucket and got AccessDenied. They were sure AWS was broken.",
      "Their organization had a service control policy that denied s3:DeleteBucket outside a break-glass role.",
      "An explicit deny anywhere beats every allow. AWS was working exactly as designed, and the bucket was saved from a mistake.",
    ],
    moral: "In IAM evaluation, an explicit Deny always wins. Then a matching Allow is required. Otherwise the default is deny.",
    doc: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html",
  },
  {
    id: "subnet-small",
    title: "The /28 That Ran Out",
    topics: ["cidr", "AWS", "Networking", "VPC"],
    pages: [
      "A team created a /28 subnet for a cluster. Sixteen addresses seemed like plenty for three nodes.",
      "AWS reserves five addresses in every subnet. Each node also took several IPs for Pods. On the first scale-out, new Pods were stuck waiting for addresses.",
      "They migrated to /22 subnets in a larger VPC range. Planning the address space took an afternoon. The migration took two sprints.",
    ],
    moral: "Plan subnets for growth, and remember that AWS reserves five addresses in every subnet.",
    doc: "https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html",
  },
  {
    id: "leaked-key",
    title: "Six Minutes",
    topics: ["incident", "Git", "AWS", "Security"],
    pages: [
      "A developer pushed an access key to a public repository at 14:02. At 14:08 someone was already launching instances in a region nobody used.",
      "Deleting the commit did not help. The key was in clones, forks and caches.",
      "They deactivated the key, reviewed CloudTrail for what it did, and added a secret scanner to CI. The bill was refunded. The lesson was not.",
    ],
    moral: "A leaked credential must be revoked first. Rewriting history does not make it secret again.",
    doc: "https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning",
  },
  {
    id: "inodes",
    title: "The Disk With Free Space",
    topics: ["incident", "Linux", "shell"],
    pages: [
      "The server said No space left on device. df -h said the disk was 40% used. The engineer refreshed df four times, as if that would help.",
      "df -i told the real story. A cache directory held eleven million tiny files and every inode was taken.",
      "They cleaned the cache, added a retention job, and put inode usage on the dashboard next to disk space.",
    ],
    moral: "Disks run out of inodes as well as bytes. Check df -i when the numbers do not add up.",
    doc: "https://man7.org/linux/man-pages/man1/df.1.html",
  },
  {
    id: "public-bucket",
    title: "The Bucket Everyone Could Read",
    topics: ["bugs", "Terraform", "AWS", "Security"],
    pages: [
      "A Terraform module set a bucket ACL to public-read so a website could load images. The bucket also held invoices.",
      "A researcher found it with a simple scan and kindly emailed the team on a Sunday.",
      "They turned on Block Public Access at the account level and served images through CloudFront with origin access control.",
    ],
    moral: "Keep S3 Block Public Access on. Serve public content through a CDN with controlled access to the origin.",
    doc: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html",
  },
  {
    id: "latest-tag",
    title: "Works on Tuesday",
    topics: ["bugs", "Docker", "CI", "Containers"],
    pages: [
      "A Dockerfile started with FROM node:latest. The build passed on Monday. On Tuesday the same commit failed.",
      "A new major Node version had been published overnight and latest moved with it.",
      "They pinned the base image to a specific version and let Dependabot propose upgrades as pull requests they could test.",
    ],
    moral: "Pin image versions so the same commit builds the same artifact. Upgrade on purpose.",
    doc: "https://docs.docker.com/build/building/best-practices/#pin-base-image-versions",
  },
  {
    id: "force-push",
    title: "The Force Push",
    topics: ["matcher", "quiz", "Git"],
    pages: [
      "Someone ran git push --force on main to tidy their commits. Three colleagues' work disappeared from the remote.",
      "One engineer still had the old commits in their local reflog. They pushed them back to a branch and the team rebuilt main from it.",
      "Main was protected that afternoon, and force pushes were limited to personal branches.",
    ],
    moral: "Protect shared branches. On shared history, use git revert. git reflog can rescue lost commits locally.",
    doc: "https://git-scm.com/docs/git-reflog",
  },
  {
    id: "hpa-cold",
    title: "The Autoscaler That Was Too Late",
    topics: ["k8s", "Kubernetes", "autoscaling", "SRE"],
    pages: [
      "A marketing email went out to two million people at 09:00. Traffic jumped tenfold in ninety seconds.",
      "The HorizontalPodAutoscaler did its job and asked for more Pods. The nodes were full, so the new Pods stayed Pending while the cluster autoscaler fetched new machines.",
      "Next time the team scaled up before the email, and kept a small buffer of spare capacity for surprises.",
    ],
    moral: "Pod autoscaling needs node capacity behind it. For known events, scale ahead of time.",
    doc: "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/",
  },
  {
    id: "drain",
    title: "One Node, Every Replica",
    topics: ["k8s", "Kubernetes", "availability", "maintenance"],
    pages: [
      "All three replicas of the login service happened to run on the same node. Then that node was drained for a kernel upgrade.",
      "Login was down for four minutes while the Pods were rescheduled elsewhere.",
      "The team added a PodDisruptionBudget and topology spread constraints. Now a drain waits rather than taking every replica at once.",
    ],
    moral: "PodDisruptionBudgets and spread constraints keep a service available during voluntary disruptions.",
    doc: "https://kubernetes.io/docs/concepts/workloads/pods/disruptions/",
  },
];

const normalize = (value) => String(value).toLowerCase();

// Prefer a story that matches the current screen and was not told recently.
export function pickStory(screen, recent = [], rng = Math.random) {
  const wanted = new Set([screen?.id, ...(screen?.concepts ?? [])].filter(Boolean).map(normalize));
  const gameId = normalize(String(screen?.id ?? "").split("-")[0]);
  wanted.add(gameId);
  const fresh = stories.filter((story) => !recent.includes(story.id));
  const pool = fresh.length ? fresh : stories;
  const matching = pool.filter((story) => story.topics.some((topic) => wanted.has(normalize(topic))));
  const choices = matching.length ? matching : pool;
  return choices[Math.floor(rng() * choices.length)];
}
