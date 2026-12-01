const CLOUD_REGIONS = {
  aws: [
    {
      id: "us-east-1",
      name: "US East (N. Virginia)",
      provider: "aws",
      location: "North Virginia, USA",
      isDefault: true,
      zones: [
        { zoneName: "us-east-1a", zoneId: "use1-az1", status: "available" },
        { zoneName: "us-east-1b", zoneId: "use1-az2", status: "available" },
        { zoneName: "us-east-1c", zoneId: "use1-az4", status: "available" },
        { zoneName: "us-east-1d", zoneId: "use1-az6", status: "available" },
        { zoneName: "us-east-1e", zoneId: "use1-az3", status: "available" },
        { zoneName: "us-east-1f", zoneId: "use1-az5", status: "available" }
      ]
    },
    {
      id: "us-east-2",
      name: "US East (Ohio)",
      provider: "aws",
      location: "Ohio, USA",
      zones: [
        { zoneName: "us-east-2a", zoneId: "use2-az1", status: "available" },
        { zoneName: "us-east-2b", zoneId: "use2-az2", status: "available" },
        { zoneName: "us-east-2c", zoneId: "use2-az3", status: "available" }
      ]
    },
    {
      id: "us-west-2",
      name: "US West (Oregon)",
      provider: "aws",
      location: "Oregon, USA",
      zones: [
        { zoneName: "us-west-2a", zoneId: "usw2-az1", status: "available" },
        { zoneName: "us-west-2b", zoneId: "usw2-az2", status: "available" },
        { zoneName: "us-west-2c", zoneId: "usw2-az3", status: "available" },
        { zoneName: "us-west-2d", zoneId: "usw2-az4", status: "available" }
      ]
    },
    {
      id: "eu-west-1",
      name: "Europe (Ireland)",
      provider: "aws",
      location: "Dublin, Ireland",
      zones: [
        { zoneName: "eu-west-1a", zoneId: "euw1-az1", status: "available" },
        { zoneName: "eu-west-1b", zoneId: "euw1-az2", status: "available" },
        { zoneName: "eu-west-1c", zoneId: "euw1-az3", status: "available" }
      ]
    },
    {
      id: "eu-central-1",
      name: "Europe (Frankfurt)",
      provider: "aws",
      location: "Frankfurt, Germany",
      zones: [
        { zoneName: "eu-central-1a", zoneId: "euc1-az1", status: "available" },
        { zoneName: "eu-central-1b", zoneId: "euc1-az2", status: "available" },
        { zoneName: "eu-central-1c", zoneId: "euc1-az3", status: "available" }
      ]
    },
    {
      id: "ap-south-1",
      name: "Asia Pacific (Mumbai)",
      provider: "aws",
      location: "Mumbai, India",
      zones: [
        { zoneName: "ap-south-1a", zoneId: "aps1-az1", status: "available" },
        { zoneName: "ap-south-1b", zoneId: "aps1-az2", status: "available" },
        { zoneName: "ap-south-1c", zoneId: "aps1-az3", status: "available" }
      ]
    },
    {
      id: "ap-southeast-1",
      name: "Asia Pacific (Singapore)",
      provider: "aws",
      location: "Singapore",
      zones: [
        { zoneName: "ap-southeast-1a", zoneId: "apse1-az1", status: "available" },
        { zoneName: "ap-southeast-1b", zoneId: "apse1-az2", status: "available" },
        { zoneName: "ap-southeast-1c", zoneId: "apse1-az3", status: "available" }
      ]
    },
    {
      id: "ap-northeast-1",
      name: "Asia Pacific (Tokyo)",
      provider: "aws",
      location: "Tokyo, Japan",
      zones: [
        { zoneName: "ap-northeast-1a", zoneId: "apne1-az1", status: "available" },
        { zoneName: "ap-northeast-1c", zoneId: "apne1-az2", status: "available" },
        { zoneName: "ap-northeast-1d", zoneId: "apne1-az4", status: "available" }
      ]
    }
  ],
  azure: [
    {
      id: "eastus",
      name: "East US",
      provider: "azure",
      location: "Virginia, USA",
      isDefault: true,
      zones: [
        { zoneName: "eastus-1", zoneId: "zone-1", status: "available" },
        { zoneName: "eastus-2", zoneId: "zone-2", status: "available" },
        { zoneName: "eastus-3", zoneId: "zone-3", status: "available" }
      ]
    },
    {
      id: "westeurope",
      name: "West Europe",
      provider: "azure",
      location: "Netherlands",
      zones: [
        { zoneName: "westeurope-1", zoneId: "zone-1", status: "available" },
        { zoneName: "westeurope-2", zoneId: "zone-2", status: "available" },
        { zoneName: "westeurope-3", zoneId: "zone-3", status: "available" }
      ]
    },
    {
      id: "centralindia",
      name: "Central India",
      provider: "azure",
      location: "Pune, India",
      zones: [
        { zoneName: "centralindia-1", zoneId: "zone-1", status: "available" },
        { zoneName: "centralindia-2", zoneId: "zone-2", status: "available" },
        { zoneName: "centralindia-3", zoneId: "zone-3", status: "available" }
      ]
    }
  ],
  gcp: [
    {
      id: "us-central1",
      name: "us-central1 (Iowa)",
      provider: "gcp",
      location: "Iowa, USA",
      isDefault: true,
      zones: [
        { zoneName: "us-central1-a", zoneId: "zone-a", status: "available" },
        { zoneName: "us-central1-b", zoneId: "zone-b", status: "available" },
        { zoneName: "us-central1-c", zoneId: "zone-c", status: "available" },
        { zoneName: "us-central1-f", zoneId: "zone-f", status: "available" }
      ]
    },
    {
      id: "europe-west1",
      name: "europe-west1 (Belgium)",
      provider: "gcp",
      location: "St. Ghislain, Belgium",
      zones: [
        { zoneName: "europe-west1-b", zoneId: "zone-b", status: "available" },
        { zoneName: "europe-west1-c", zoneId: "zone-c", status: "available" },
        { zoneName: "europe-west1-d", zoneId: "zone-d", status: "available" }
      ]
    },
    {
      id: "asia-south1",
      name: "asia-south1 (Mumbai)",
      provider: "gcp",
      location: "Mumbai, India",
      zones: [
        { zoneName: "asia-south1-a", zoneId: "zone-a", status: "available" },
        { zoneName: "asia-south1-b", zoneId: "zone-b", status: "available" },
        { zoneName: "asia-south1-c", zoneId: "zone-c", status: "available" }
      ]
    }
  ],
  oci: [
    {
      id: "us-ashburn-1",
      name: "US East (Ashburn)",
      provider: "oci",
      location: "Ashburn, VA",
      isDefault: true,
      zones: [
        { zoneName: "AD-1", zoneId: "ad-1", status: "available" },
        { zoneName: "AD-2", zoneId: "ad-2", status: "available" },
        { zoneName: "AD-3", zoneId: "ad-3", status: "available" }
      ]
    },
    {
      id: "eu-frankfurt-1",
      name: "Germany Central (Frankfurt)",
      provider: "oci",
      location: "Frankfurt, Germany",
      zones: [
        { zoneName: "AD-1", zoneId: "ad-1", status: "available" },
        { zoneName: "AD-2", zoneId: "ad-2", status: "available" },
        { zoneName: "AD-3", zoneId: "ad-3", status: "available" }
      ]
    }
  ]
};
const getDefaultRegion = (provider) => {
  const regions = CLOUD_REGIONS[provider] || CLOUD_REGIONS.aws;
  return regions.find((r) => r.isDefault) || regions[0];
};
const getRegionById = (provider, regionId) => {
  const regions = CLOUD_REGIONS[provider] || CLOUD_REGIONS.aws;
  return regions.find((r) => r.id === regionId) || getDefaultRegion(provider);
};
const formatIsoTimestampToAwsStyle = (isoString) => {
  if (!isoString) return "None";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleString("en-US", {
      month: "long",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZoneName: "short"
    });
  } catch {
    return isoString;
  }
};
export {
  CLOUD_REGIONS,
  formatIsoTimestampToAwsStyle,
  getDefaultRegion,
  getRegionById
};
