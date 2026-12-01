import { useState, useEffect } from "react";
import { api } from "../services/api.js";
import { malpracticeDetector } from "../utils/malpracticeDetector.js";
import {
  PageHeader,
  StatRow,
  StatCard,
  SubTabs,
  Card,
  Button,
  XsButton,
  Badge,
  StatusBadge,
  Empty,
  Modal,
  Field,
  FieldGrid,
  Input,
  Select,
  Note,
  Toast,
  Icon,
  Cell
} from "../design-system/index.jsx";

const NetworkingView = ({
  provider,
  sandboxId,
  vpcs,
  onRefresh,
  activeSubTab,
  onSubTabChange,
  onOpenSubnetsInNewTab
}) => {
  const [internalTab, setInternalTab] = useState(activeSubTab || "vpcs");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (activeSubTab) setInternalTab(activeSubTab);
  }, [activeSubTab]);

  const activeTab = activeSubTab || internalTab;
  const handleTabChange = (tab) => {
    setInternalTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  const showToast = (message, tone = "ok") => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const [showVpcModal, setShowVpcModal] = useState(false);
  const [showSubnetModal, setShowSubnetModal] = useState(false);
  const [showSgModal, setShowSgModal] = useState(false);

  const [vpcName, setVpcName] = useState("");
  const [cidrBlock, setCidrBlock] = useState("10.0.0.0/16");
  const [selectedVpcId, setSelectedVpcId] = useState(vpcs[0]?.id || "");
  const [subnetName, setSubnetName] = useState("");
  const [subnetCidr, setSubnetCidr] = useState("10.0.1.0/24");
  const [az, setAz] = useState("zone-a");
  const [sgName, setSgName] = useState("");
  const [sgDesc, setSgDesc] = useState("");
  const [sgPort, setSgPort] = useState("80");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const providerNetworkTerm =
    provider === "azure"
      ? "Virtual Network (VNet)"
      : provider === "oci"
        ? "Virtual Cloud Network (VCN)"
        : "Virtual Private Cloud (VPC)";
  const shortNetTerm = provider === "azure" ? "VNet" : provider === "oci" ? "VCN" : "VPC";

  const handleCreateVpc = async (e) => {
    if (!malpracticeDetector.verifyHumanInteraction("Create Network VPC", e)) return;
    setIsSubmitting(true);
    try {
      await api.createNetwork(provider, {
        sandboxId,
        name: vpcName.trim() || `${provider}-net-${Math.random().toString(36).substring(2, 6)}`,
        cidrBlock
      });
      setShowVpcModal(false);
      setVpcName("");
      showToast(`Created ${shortNetTerm} (${cidrBlock}).`);
      onRefresh();
    } catch (err) {
      showToast(`VPC creation error: ${err.message}`, "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSubnet = async (e) => {
    if (!malpracticeDetector.verifyHumanInteraction("Create Subnet", e)) return;
    setIsSubmitting(true);
    try {
      await api.createSubnet(provider, selectedVpcId || vpcs[0]?.id, {
        sandboxId,
        name: subnetName.trim() || `subnet-${Math.random().toString(36).substring(2, 6)}`,
        cidrBlock: subnetCidr,
        availabilityZone: az
      });
      setShowSubnetModal(false);
      setSubnetName("");
      showToast(`Created subnet (${subnetCidr}).`);
      onRefresh();
    } catch (err) {
      showToast(`Subnet creation error: ${err.message}`, "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSg = async (e) => {
    if (!malpracticeDetector.verifyHumanInteraction("Create Security Group", e)) return;
    setIsSubmitting(true);
    try {
      await api.createSecurityGroup(provider, selectedVpcId || vpcs[0]?.id, {
        sandboxId,
        name: sgName.trim() || "custom-security-group",
        description: sgDesc.trim() || "Web tier firewall rules",
        rules: [
          { protocol: "tcp", portRange: sgPort, source: "0.0.0.0/0", type: "inbound" },
          { protocol: "all", portRange: "all", source: "0.0.0.0/0", type: "outbound" }
        ]
      });
      setShowSgModal(false);
      setSgName("");
      setSgDesc("");
      showToast("Created security group with ingress/egress rules.");
      onRefresh();
    } catch (err) {
      showToast(`Security group error: ${err.message}`, "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const allSubnets = vpcs.flatMap((v) => (v.subnets || []).map((s) => ({ ...s, vpcName: v.name })));
  const allSecurityGroups = vpcs.flatMap((v) =>
    (v.securityGroups || []).map((sg) => ({ ...sg, vpcName: v.name }))
  );
  const publicSubnets = allSubnets.filter((s) => s.isPublic).length;

  const vpcOptions = vpcs.map((v) => ({
    value: v.id,
    label: `${v.name} (${v.cidrBlock})`
  }));

  return (
    <>
      <PageHeader
        title={`${providerNetworkTerm} & Topology`}
        sub={`${vpcs.length} networks · ${allSubnets.length} subnets · ${allSecurityGroups.length} security groups`}
        why="Configure software-defined networks, CIDR allocation, subnets, and stateful firewall groups inside your Floci sandbox."
      >
        <Button variant="ghost" size="sm" icon="sync" onClick={onRefresh}>
          Refresh
        </Button>
        {activeTab === "vpcs" && (
          <Button size="sm" icon="plus" onClick={() => setShowVpcModal(true)}>
            Create {shortNetTerm}
          </Button>
        )}
        {activeTab === "subnets" && (
          <>
            {onOpenSubnetsInNewTab && (
              <Button variant="ghost" size="sm" icon="copy" onClick={onOpenSubnetsInNewTab}>
                Open Subnets in New Tab
              </Button>
            )}
            <Button
              size="sm"
              icon="plus"
              onClick={() => {
                if (!selectedVpcId && vpcs[0]?.id) setSelectedVpcId(vpcs[0].id);
                setShowSubnetModal(true);
              }}
            >
              Create Subnet
            </Button>
          </>
        )}
        {activeTab === "security_groups" && (
          <Button
            size="sm"
            icon="plus"
            onClick={() => {
              if (!selectedVpcId && vpcs[0]?.id) setSelectedVpcId(vpcs[0].id);
              setShowSgModal(true);
            }}
          >
            Create Security Group
          </Button>
        )}
      </PageHeader>

      <StatRow n={4}>
        <StatCard
          label={`${shortNetTerm} Networks`}
          icon="network"
          value={vpcs.length}
          sub={`${provider.toUpperCase()} virtual networks`}
        />
        <StatCard
          label="Total Subnets"
          icon="grid"
          value={allSubnets.length}
          sub={`${publicSubnets} public · ${allSubnets.length - publicSubnets} private`}
        />
        <StatCard
          label="Security Groups"
          icon="shield"
          value={allSecurityGroups.length}
          sub="Stateful ingress/egress"
        />
        <StatCard
          label="Primary CIDR"
          icon="globe"
          value={vpcs[0]?.cidrBlock || "—"}
          tone="ac"
          sub={vpcs[0]?.name || "No network"}
        />
      </StatRow>

      <SubTabs
        value={activeTab}
        onChange={handleTabChange}
        options={[
          { value: "vpcs", label: `Networks (${vpcs.length})`, icon: <Icon name="network" size={14} /> },
          { value: "subnets", label: `Subnets (${allSubnets.length})`, icon: <Icon name="grid" size={14} /> },
          {
            value: "security_groups",
            label: `Security Groups (${allSecurityGroups.length})`,
            icon: <Icon name="shield" size={14} />
          }
        ]}
      />

      {activeTab === "vpcs" && (
        <Card title="Virtual Networks" sub="Isolated IPv4 CIDR address blocks">
          {vpcs.length === 0 ? (
            <Empty icon="network" title="No networks created" hint="Create a VPC to allocate subnets and security groups." />
          ) : (
            <div className="n-tw">
              <table className="n-tbl">
                <thead>
                  <tr>
                    <th>Network Name / ID</th>
                    <th>IPv4 CIDR</th>
                    <th>State</th>
                    <th>Type</th>
                    <th>Subnets</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {vpcs.map((vpc) => (
                    <tr key={vpc.id}>
                      <td>
                        <Cell main={vpc.name} sub={vpc.id} />
                      </td>
                      <td className="mono" style={{ color: "var(--ac)" }}>
                        {vpc.cidrBlock}
                      </td>
                      <td>
                        <StatusBadge status="Active" />
                      </td>
                      <td>
                        <Badge tone={vpc.isDefault ? "b-c" : "b-m"}>
                          {vpc.isDefault ? "Default" : "Custom"}
                        </Badge>
                      </td>
                      <td className="mono">{vpc.subnets?.length || 0}</td>
                      <td className="mono" style={{ color: "var(--tx2)" }}>
                        {(vpc.createdAt || "").slice(0, 10) || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === "subnets" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Note>
            <b>In-app tab isolation:</b> Reference subnet CIDRs side-by-side while launching instances using{" "}
            <b>Open Subnets in New Tab</b> without leaving the console.
          </Note>

          <Card title="Subnet Allocations" sub="CIDR blocks mapped to availability zones">
            {allSubnets.length === 0 ? (
              <Empty icon="grid" title="No subnets configured" hint="Create a subnet inside any active VPC." />
            ) : (
              <div className="n-tw">
                <table className="n-tbl">
                  <thead>
                    <tr>
                      <th>Subnet Name / ID</th>
                      <th>Parent Network</th>
                      <th>CIDR Block</th>
                      <th>Availability Zone</th>
                      <th>Route</th>
                      <th className="n-ta-r">Controls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allSubnets.map((sub) => (
                      <tr key={sub.id}>
                        <td>
                          <Cell main={sub.name} sub={sub.id} />
                        </td>
                        <td className="mono">{sub.vpcName}</td>
                        <td className="mono" style={{ color: "var(--ac)" }}>
                          {sub.cidrBlock}
                        </td>
                        <td className="mono" style={{ color: "var(--tx2)" }}>
                          {sub.availabilityZone}
                        </td>
                        <td>
                          <Badge tone={sub.isPublic ? "b-g" : "b-m"}>
                            {sub.isPublic ? "Public (IGW)" : "Private"}
                          </Badge>
                        </td>
                        <td className="n-ta-r">
                          {onOpenSubnetsInNewTab && (
                            <XsButton
                              tone="mute"
                              icon="copy"
                              label="Duplicate tab"
                              onClick={onOpenSubnetsInNewTab}
                            >
                              Duplicate tab
                            </XsButton>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === "security_groups" && (
        <Card title="Security Groups" sub="Inbound ingress and outbound egress firewall rules">
          {allSecurityGroups.length === 0 ? (
            <Empty icon="shield" title="No security groups" hint="Create a security group to filter TCP/UDP traffic." />
          ) : (
            <div className="n-tw">
              <table className="n-tbl">
                <thead>
                  <tr>
                    <th>Security Group</th>
                    <th>Parent Network</th>
                    <th>Inbound Rules</th>
                    <th>Outbound Rules</th>
                  </tr>
                </thead>
                <tbody>
                  {allSecurityGroups.map((sg) => {
                    const inbound = (sg.rules || []).filter((r) => r.type === "inbound");
                    const outbound = (sg.rules || []).filter((r) => r.type === "outbound");
                    return (
                      <tr key={sg.id}>
                        <td>
                          <Cell main={sg.name} sub={sg.description} />
                        </td>
                        <td className="mono">{sg.vpcName}</td>
                        <td>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {inbound.map((r, idx) => (
                              <span key={idx} className="n-chip">
                                {r.protocol.toUpperCase()} {r.portRange} ({r.source})
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {outbound.map((_, idx) => (
                              <span key={idx} className="n-chip">
                                ALL TRAFFIC (0.0.0.0/0)
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {showVpcModal && (
        <Modal
          eyebrow={`${provider.toUpperCase()} Networking`}
          title={`Create ${providerNetworkTerm}`}
          size="sm"
          saving={isSubmitting}
          confirmLabel={`Create ${shortNetTerm}`}
          onClose={() => setShowVpcModal(false)}
          onConfirm={handleCreateVpc}
        >
          <FieldGrid cols={1}>
            <Field label="Network name">
              <Input
                value={vpcName}
                onChange={(e) => setVpcName(e.target.value)}
                placeholder="production-vpc"
                autoFocus
              />
            </Field>
            <Field label="IPv4 CIDR block">
              <Input
                className="mono"
                value={cidrBlock}
                onChange={(e) => setCidrBlock(e.target.value)}
                placeholder="10.0.0.0/16"
              />
            </Field>
          </FieldGrid>
        </Modal>
      )}

      {showSubnetModal && (
        <Modal
          eyebrow={`${provider.toUpperCase()} Networking`}
          title="Create subnet"
          size="sm"
          saving={isSubmitting}
          confirmLabel="Create subnet"
          onClose={() => setShowSubnetModal(false)}
          onConfirm={handleCreateSubnet}
        >
          <FieldGrid cols={1}>
            <Field label="Parent network">
              <Select
                value={selectedVpcId || vpcs[0]?.id || ""}
                onChange={setSelectedVpcId}
                options={vpcOptions}
                searchable={false}
              />
            </Field>
            <Field label="Subnet name">
              <Input
                value={subnetName}
                onChange={(e) => setSubnetName(e.target.value)}
                placeholder="public-subnet-1"
              />
            </Field>
            <Field label="Subnet CIDR block">
              <Input
                className="mono"
                value={subnetCidr}
                onChange={(e) => setSubnetCidr(e.target.value)}
                placeholder="10.0.1.0/24"
              />
            </Field>
            <Field label="Availability zone">
              <Input
                className="mono"
                value={az}
                onChange={(e) => setAz(e.target.value)}
                placeholder="us-east-1a"
              />
            </Field>
          </FieldGrid>
        </Modal>
      )}

      {showSgModal && (
        <Modal
          eyebrow={`${provider.toUpperCase()} Firewall`}
          title="Create security group"
          size="sm"
          saving={isSubmitting}
          confirmLabel="Create security group"
          onClose={() => setShowSgModal(false)}
          onConfirm={handleCreateSg}
        >
          <FieldGrid cols={1}>
            <Field label="Parent network">
              <Select
                value={selectedVpcId || vpcs[0]?.id || ""}
                onChange={setSelectedVpcId}
                options={vpcOptions}
                searchable={false}
              />
            </Field>
            <Field label="Group name">
              <Input
                value={sgName}
                onChange={(e) => setSgName(e.target.value)}
                placeholder="web-dmz-sg"
              />
            </Field>
            <Field label="Description">
              <Input
                value={sgDesc}
                onChange={(e) => setSgDesc(e.target.value)}
                placeholder="Permits inbound HTTP/HTTPS traffic"
              />
            </Field>
            <Field label="Inbound port range">
              <Input
                className="mono"
                value={sgPort}
                onChange={(e) => setSgPort(e.target.value)}
                placeholder="80"
              />
            </Field>
          </FieldGrid>
        </Modal>
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
    </>
  );
};

export { NetworkingView };
