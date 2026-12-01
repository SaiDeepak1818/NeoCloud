import {
  PageHeader,
  StatRow,
  StatCard,
  Card,
  Bar,
  Badge
} from "../design-system/index.jsx";

const ProgressView = () => {
  const providerProgress = [
    { provider: "AWS", progress: 75, completedLabs: 2, totalLabs: 2, passedExams: 1 },
    { provider: "Azure", progress: 50, completedLabs: 1, totalLabs: 2, passedExams: 0 },
    { provider: "GCP", progress: 50, completedLabs: 1, totalLabs: 2, passedExams: 0 },
    { provider: "OCI", progress: 25, completedLabs: 0, totalLabs: 1, passedExams: 0 }
  ];

  const badges = [
    {
      title: "VPC Architect",
      provider: "AWS",
      desc: "Configured custom VPC CIDR blocks, subnets, and stateful security groups in Floci.",
      date: "Yesterday"
    },
    {
      title: "S3 Operations",
      provider: "AWS",
      desc: "Provisioned globally unique storage buckets, policies, and static website hosting.",
      date: "3 days ago"
    },
    {
      title: "Multi-Cloud Operator",
      provider: "ALL",
      desc: "Operated compute workloads across AWS and Azure sandbox emulators.",
      date: "1 week ago"
    }
  ];

  return (
    <>
      <PageHeader
        title="Learning Progress"
        sub="4 of 7 labs completed · 1 practical exam passed · 92% practical average"
        why="Tracks hands-on competency verified directly against Floci sandbox state across AWS, Azure, GCP, and OCI."
      />

      <StatRow n={4}>
        <StatCard
          label="Labs completed"
          icon="check"
          value="4 / 7"
          tone="ac"
          sub="57% curriculum complete"
        />
        <StatCard
          label="Exams passed"
          icon="audits"
          value="1 / 2"
          sub="AWS Associate passed"
        />
        <StatCard
          label="Active streak"
          icon="clock"
          value="5"
          unit="days"
          sub="Daily hands-on cadence"
        />
        <StatCard
          label="Practical average"
          icon="medal"
          value="92"
          unit="%"
          tone="ac"
          sub="Exceeds passing threshold"
        />
      </StatRow>

      <Card
        title="Cloud Provider Tracks"
        sub="Curriculum completion by cloud platform"
      >
        <div className="n-grid n-2up">
          {providerProgress.map((track) => (
            <div
              key={track.provider}
              style={{
                padding: 16,
                borderRadius: "var(--r-nav)",
                background: "var(--bg3)",
                border: "1px solid var(--brd)",
                display: "flex",
                flexDirection: "column",
                gap: 10
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div className="n-tm">{track.provider} Track</div>
                  <div className="n-ts" style={{ marginTop: 2 }}>
                    {track.completedLabs} of {track.totalLabs} labs · {track.passedExams} exams
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 18, fontWeight: 800, color: "var(--ac)" }}>
                  {track.progress}%
                </span>
              </div>
              <Bar pct={track.progress} />
            </div>
          ))}
        </div>
      </Card>

      <Card
        title="Practical Verification Badges"
        sub="Earned by passing automated sandbox assertions"
      >
        <div className="n-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {badges.map((badge, idx) => (
            <div
              key={idx}
              style={{
                padding: 16,
                borderRadius: "var(--r-nav)",
                background: "var(--bg3)",
                border: "1px solid var(--brd)",
                display: "flex",
                flexDirection: "column",
                gap: 8
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Badge tone="b-g">{badge.provider}</Badge>
                <span className="n-ts mono">{badge.date}</span>
              </div>
              <div className="n-tm">{badge.title}</div>
              <div className="n-ts" style={{ lineHeight: 1.45 }}>
                {badge.desc}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
};

export { ProgressView };
