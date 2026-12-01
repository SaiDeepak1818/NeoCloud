import { checkServicePermission } from "../utils/policyGuard.js";
import { SubTabs, Icon, Badge, Chip } from "../design-system/index.jsx";

const SidebarNavigation = ({
  provider,
  activeService,
  onSelectService,
  currentUser,
  activeIamUser,
  activeAssumedRole,
  policies = [],
  roles = [],
  accountId = "123456789012"
}) => {
  const serviceNames = {
    aws: {
      compute: "EC2 Compute",
      network: "VPC Networking",
      storage: "S3 Storage",
      iam: "IAM Identity"
    },
    azure: {
      compute: "Virtual Machines",
      network: "Virtual Networks",
      storage: "Blob Storage",
      iam: "Azure AD / RBAC"
    },
    gcp: {
      compute: "Compute Engine",
      network: "VPC Network",
      storage: "Cloud Storage",
      iam: "Cloud IAM"
    },
    oci: {
      compute: "Compute Instances",
      network: "Virtual Cloud Network",
      storage: "Object Storage",
      iam: "Identity Domains"
    }
  };

  const navItems = [
    { id: "compute", label: serviceNames[provider].compute, icon: "server" },
    { id: "network", label: serviceNames[provider].network, icon: "network" },
    { id: "storage", label: serviceNames[provider].storage, icon: "database" },
    { id: "iam", label: serviceNames[provider].iam, icon: "shield" }
  ];

  const isRoot =
    !activeAssumedRole &&
    (currentUser?.loginType === "ROOT" || currentUser?.role === "ROOT" || currentUser?.role === "SUPER_ADMIN");

  const options = navItems.map((item) => {
    const perm = checkServicePermission(
      item.id,
      currentUser,
      activeIamUser,
      accountId,
      activeAssumedRole,
      policies,
      roles
    );
    const isLocked = !perm.allowed;
    return {
      value: item.id,
      label: isLocked ? `${item.label} (Locked)` : item.label,
      icon: (
        <Icon
          name={isLocked ? "lock" : item.icon}
          size={15}
          style={isLocked ? { color: "var(--bad)" } : undefined}
        />
      )
    };
  });

  const aside = (
    <div className="hidden md:flex items-center gap-2">
      <Chip>ACCT {accountId}</Chip>
      {activeAssumedRole ? (
        <Badge tone="b-p">ROLE · {activeAssumedRole.roleName}</Badge>
      ) : isRoot ? (
        <Badge tone="b-g">ROOT ACCESS</Badge>
      ) : activeIamUser ? (
        <Badge tone="b-c">IAM · {activeIamUser.username}</Badge>
      ) : (
        <Badge tone="b-m">LEARNER</Badge>
      )}
    </div>
  );

  return (
    <div
      style={{
        background: "var(--bg2)",
        padding: "0 20px",
        flexShrink: 0
      }}
    >
      <SubTabs
        value={activeService}
        onChange={onSelectService}
        options={options}
        aside={aside}
      />
    </div>
  );
};

export { SidebarNavigation };
