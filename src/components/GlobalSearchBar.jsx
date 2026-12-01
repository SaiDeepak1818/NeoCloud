import { useState, useRef, useEffect, useMemo } from "react";
import { Icon, Badge, StatusBadge } from "../design-system/index.jsx";

const PROVIDER_MANAGED_POLICIES = {
  aws: [
    { name: "AdministratorAccess", arn: "arn:aws:iam::aws:policy/AdministratorAccess", desc: "Provides full administrative access to all AWS resources and APIs." },
    { name: "AmazonEC2FullAccess", arn: "arn:aws:iam::aws:policy/AmazonEC2FullAccess", desc: "Provides full administrative access to Amazon EC2 and VPC resources." },
    { name: "AmazonEC2ReadOnlyAccess", arn: "arn:aws:iam::aws:policy/AmazonEC2ReadOnlyAccess", desc: "Provides read-only access to Amazon EC2 virtual machines, AMIs, and security groups." },
    { name: "AmazonS3FullAccess", arn: "arn:aws:iam::aws:policy/AmazonS3FullAccess", desc: "Provides full access to all storage buckets and objects." },
    { name: "AmazonS3ReadOnlyAccess", arn: "arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess", desc: "Provides read-only access to all storage buckets and objects." },
    { name: "AmazonVPCFullAccess", arn: "arn:aws:iam::aws:policy/AmazonVPCFullAccess", desc: "Provides full access to Amazon VPC networks, subnets, and gateways." },
    { name: "AmazonVPCReadOnlyAccess", arn: "arn:aws:iam::aws:policy/AmazonVPCReadOnlyAccess", desc: "Provides read-only access to Amazon VPC networks and route tables." },
    { name: "IAMFullAccess", arn: "arn:aws:iam::aws:policy/IAMFullAccess", desc: "Full administrative access to IAM users, groups, roles, and policy documents." },
    { name: "IAMReadOnlyAccess", arn: "arn:aws:iam::aws:policy/IAMReadOnlyAccess", desc: "Read-only access to IAM identity directory, roles, and policies." }
  ],
  azure: [
    { name: "Owner", arn: "/subscriptions/sub-id/providers/Microsoft.Authorization/roleDefinitions/owner", desc: "Grants full access to manage all resources." },
    { name: "Contributor", arn: "/subscriptions/sub-id/providers/Microsoft.Authorization/roleDefinitions/contributor", desc: "Manage all resources except role assignments." },
    { name: "Reader", arn: "/subscriptions/sub-id/providers/Microsoft.Authorization/roleDefinitions/reader", desc: "Read-only view across Azure resources." },
    { name: "Storage Blob Data Contributor", arn: "/subscriptions/sub-id/providers/Microsoft.Authorization/roleDefinitions/storage-blob-contributor", desc: "Read, write, and delete access to Azure Storage containers." }
  ],
  gcp: [
    { name: "roles/owner", arn: "roles/owner", desc: "Full access to all GCP resources and IAM bindings." },
    { name: "roles/editor", arn: "roles/editor", desc: "Deploy and edit access across GCP resources." },
    { name: "roles/viewer", arn: "roles/viewer", desc: "Read-only inspection access." },
    { name: "roles/storage.admin", arn: "roles/storage.admin", desc: "Full control over Cloud Storage buckets and objects." }
  ],
  oci: [
    { name: "Administrator", arn: "ocid1.policy.oc1..admin", desc: "Full tenancy administrator rights." },
    { name: "ComputeAdmin", arn: "ocid1.policy.oc1..compute", desc: "Manage compute instances and boot volumes." },
    { name: "NetworkAdmin", arn: "ocid1.policy.oc1..network", desc: "Manage VCNs, subnets, and security lists." },
    { name: "StorageAdmin", arn: "ocid1.policy.oc1..storage", desc: "Manage Object Storage buckets." }
  ]
};

const CONSOLE_SERVICES = [
  { id: "svc-compute", name: "EC2 / Compute Instances", desc: "Virtual server management, provisioning, start and stop", service: "compute", view: "console" },
  { id: "svc-vpcs", name: "VPC & Networks", desc: "Virtual Private Clouds, CIDR blocks, isolated subnets", service: "network", view: "console", subTab: "vpcs" },
  { id: "svc-subnets", name: "Subnets Configuration", desc: "Private and public subnets, availability zones, routing", service: "network", view: "console", subTab: "subnets" },
  { id: "svc-sg", name: "Security Groups", desc: "Firewall rules, inbound ingress and outbound egress ports", service: "network", view: "console", subTab: "security_groups" },
  { id: "svc-storage", name: "S3 / Object Storage", desc: "Storage buckets, local file objects, and static website hosting", service: "storage", view: "console" },
  { id: "svc-iam", name: "IAM Identity & Access Management", desc: "Users, roles, permissions policies, and credential simulator", service: "iam", view: "console" },
  { id: "svc-labs", name: "Hands-on Learning Labs", desc: "Structured scenarios with automated verification", service: "", view: "labs" },
  { id: "svc-exams", name: "Cloud Certification Exams", desc: "Timed practical scenario examinations with scoring", service: "", view: "exams" },
  { id: "svc-terminal", name: "Cloud Shell CLI Terminal", desc: "Interactive shell with cloud CLI tools", service: "", view: "terminal" },
  { id: "svc-progress", name: "Student Progress", desc: "Domain competency tracking and lab completions", service: "", view: "progress" }
];

const TYPE_ICON = {
  instance: "server",
  vpc: "network",
  subnet: "grid",
  security_group: "shield",
  policy: "lock",
  bucket: "database",
  user: "alloc",
  role: "shield",
  service: "dash"
};

const GlobalSearchBar = ({
  activeProvider,
  instances = [],
  vpcs = [],
  policies = [],
  buckets = [],
  iamUsers = [],
  roles = [],
  onSelectResult
}) => {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = e.target;
      const isInput =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isInput)) {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 40);
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const allResources = useMemo(() => {
    const results = [];
    instances.forEach((inst) => {
      results.push({
        id: inst.id,
        title: inst.name || inst.id,
        subtitle: `${inst.id} · ${inst.instanceType} · IP ${inst.privateIp || inst.publicIp || "unassigned"} · ${inst.vpcId}`,
        type: "instance",
        category: "instances",
        provider: inst.provider,
        badge: inst.instanceType,
        status: inst.status,
        targetService: "compute",
        targetView: "console"
      });
    });

    vpcs.forEach((vpc) => {
      results.push({
        id: vpc.id,
        title: vpc.name || vpc.id,
        subtitle: `${vpc.id} · CIDR ${vpc.cidrBlock} · ${vpc.subnets?.length || 0} subnets`,
        type: "vpc",
        category: "vpcs",
        provider: vpc.provider,
        badge: vpc.isDefault ? "Default VPC" : "VPC",
        tone: "b-c",
        targetService: "network",
        targetView: "console",
        targetSubTab: "vpcs"
      });
      (vpc.subnets || []).forEach((sub) => {
        results.push({
          id: sub.id,
          title: sub.name || sub.id,
          subtitle: `${sub.id} · CIDR ${sub.cidrBlock} · AZ ${sub.availabilityZone}`,
          type: "subnet",
          category: "vpcs",
          provider: vpc.provider,
          badge: sub.isPublic ? "Public Subnet" : "Private Subnet",
          tone: sub.isPublic ? "b-g" : "b-m",
          targetService: "network",
          targetView: "console",
          targetSubTab: "subnets"
        });
      });
      (vpc.securityGroups || []).forEach((sg) => {
        results.push({
          id: sg.id,
          title: sg.name || sg.id,
          subtitle: `${sg.id} · ${sg.description || "Firewall rule group"}`,
          type: "security_group",
          category: "vpcs",
          provider: vpc.provider,
          badge: "Security Group",
          tone: "b-p",
          targetService: "network",
          targetView: "console",
          targetSubTab: "security_groups"
        });
      });
    });

    policies.forEach((pol) => {
      results.push({
        id: pol.id,
        title: pol.name,
        subtitle: `${pol.arn} · ${pol.description || "Permissions policy"}`,
        type: "policy",
        category: "policies",
        provider: pol.provider || activeProvider,
        badge: pol.policyType === "MANAGED" ? "Managed" : "Custom Policy",
        tone: "b-p",
        targetService: "iam",
        targetView: "console"
      });
    });

    const managedList = PROVIDER_MANAGED_POLICIES[activeProvider] || PROVIDER_MANAGED_POLICIES.aws;
    managedList.forEach((mp) => {
      if (!policies.some((p) => p.name === mp.name)) {
        results.push({
          id: `managed-${mp.name}`,
          title: mp.name,
          subtitle: `${mp.arn} · ${mp.desc}`,
          type: "policy",
          category: "policies",
          provider: activeProvider,
          badge: `${activeProvider.toUpperCase()} Managed`,
          tone: "b-p",
          targetService: "iam",
          targetView: "console"
        });
      }
    });

    buckets.forEach((b) => {
      results.push({
        id: b.id || b.name,
        title: b.name,
        subtitle: `${b.region || "global"} · ${b.objectsCount || 0} objects · ${b.storageClass || "STANDARD"}`,
        type: "bucket",
        category: "storage",
        provider: b.provider || activeProvider,
        badge: "Bucket",
        tone: "b-y",
        targetService: "storage",
        targetView: "console"
      });
    });

    iamUsers.forEach((u) => {
      results.push({
        id: u.id,
        title: u.username,
        subtitle: `${u.arn || `arn:aws:iam::user/${u.username}`} · ${u.attachedPolicies?.length || 0} policies`,
        type: "user",
        category: "policies",
        provider: u.provider || activeProvider,
        badge: "IAM User",
        tone: "b-c",
        targetService: "iam",
        targetView: "console"
      });
    });

    roles.forEach((r) => {
      results.push({
        id: r.id || r.roleName,
        title: r.roleName,
        subtitle: `${r.arn || `arn:aws:iam::role/${r.roleName}`} · ${r.description || "IAM Role"}`,
        type: "role",
        category: "policies",
        provider: r.provider || activeProvider,
        badge: "IAM Role",
        tone: "b-p",
        targetService: "iam",
        targetView: "console"
      });
    });

    CONSOLE_SERVICES.forEach((svc) => {
      results.push({
        id: svc.id,
        title: svc.name,
        subtitle: svc.desc,
        type: "service",
        category: "services",
        provider: activeProvider,
        badge: "Service",
        tone: "b-g",
        targetService: svc.service,
        targetView: svc.view,
        targetSubTab: svc.subTab
      });
    });

    return results;
  }, [instances, vpcs, policies, buckets, iamUsers, roles, activeProvider]);

  const filteredResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    let list = allResources;
    if (activeCategory !== "all") {
      list = list.filter((item) => item.category === activeCategory);
    }
    if (!trimmed) return list.slice(0, 10);
    return list
      .filter((item) => {
        return (
          item.title.toLowerCase().includes(trimmed) ||
          item.subtitle.toLowerCase().includes(trimmed) ||
          item.id.toLowerCase().includes(trimmed) ||
          item.type.toLowerCase().includes(trimmed) ||
          (item.badge && item.badge.toLowerCase().includes(trimmed))
        );
      })
      .slice(0, 25);
  }, [allResources, query, activeCategory]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredResults]);

  const handleSelect = (result) => {
    setIsOpen(false);
    setQuery("");
    onSelectResult(result);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredResults.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredResults[selectedIndex]) handleSelect(filteredResults[selectedIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const categories = [
    { id: "all", label: "All", count: allResources.length },
    { id: "instances", label: "Instances", count: allResources.filter((r) => r.category === "instances").length },
    { id: "vpcs", label: "VPCs", count: allResources.filter((r) => r.category === "vpcs").length },
    { id: "storage", label: "Storage", count: allResources.filter((r) => r.category === "storage").length },
    { id: "policies", label: "IAM & Policies", count: allResources.filter((r) => r.category === "policies").length },
    { id: "services", label: "Services", count: allResources.filter((r) => r.category === "services").length }
  ];

  return (
    <div style={{ position: "relative", flex: 1, maxWidth: 480, minWidth: 180 }} ref={containerRef}>
      <div className="n-search" style={{ width: "100%" }}>
        <Icon name="search" size={15} />
        <Badge tone="b-g">{activeProvider.toUpperCase()}</Badge>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleInputKeyDown}
          placeholder="Search instances, VPCs, buckets, policies... (/)"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            style={{
              border: 0,
              background: "transparent",
              color: "var(--tx2)",
              cursor: "pointer",
              display: "inline-flex",
              padding: 2
            }}
            aria-label="Clear search"
          >
            <Icon name="close" size={14} />
          </button>
        ) : (
          <span className="n-chip hidden sm:inline-flex" style={{ fontSize: 10, padding: "2px 6px" }}>
            Ctrl K
          </span>
        )}
      </div>

      {isOpen && (
        <div
          className="n-sel-pop"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "calc(100% + 6px)",
            minWidth: 380,
            padding: 8
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 4,
              flexWrap: "wrap",
              paddingBottom: 8,
              borderBottom: "1px solid var(--brd)",
              marginBottom: 6
            }}
          >
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={activeCategory === c.id ? "n-xs" : "n-xs mute"}
              >
                {c.label} <span className="mono">({c.count})</span>
              </button>
            ))}
          </div>

          <div className="n-sel-list" style={{ maxHeight: 320 }}>
            {filteredResults.length === 0 ? (
              <div className="n-empty-state" style={{ padding: "22px 12px" }}>
                <div className="n-empty-t">No resources matching &ldquo;{query}&rdquo;</div>
                <div className="n-empty-h">
                  Search by instance ID, VPC CIDR, bucket name, or IAM policy.
                </div>
              </div>
            ) : (
              filteredResults.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    type="button"
                    key={`${item.type}-${item.id}-${idx}`}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    style={{
                      width: "100%",
                      border: `1px solid ${isSelected ? "var(--ac-brd)" : "transparent"}`,
                      background: isSelected ? "var(--ac-dim)" : "transparent",
                      borderRadius: "var(--r-xs)",
                      padding: "8px 10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      textAlign: "left",
                      cursor: "pointer",
                      color: "var(--tx)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: "var(--r-xs)",
                          background: "var(--bg3)",
                          border: "1px solid var(--brd)",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "var(--ac)",
                          flexShrink: 0
                        }}
                      >
                        <Icon name={TYPE_ICON[item.type] || "search"} size={14} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span className="n-tm n-trunc">{item.title}</span>
                          {item.status ? (
                            <StatusBadge status={item.status} />
                          ) : item.badge ? (
                            <Badge tone={item.tone || "b-m"}>{item.badge}</Badge>
                          ) : null}
                        </div>
                        <div className="n-ts n-trunc mono" style={{ marginTop: 2 }}>
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <Icon name="chevR" size={14} style={{ color: isSelected ? "var(--ac)" : "var(--tx3)" }} />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export { GlobalSearchBar };
