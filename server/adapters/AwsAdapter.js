import { IamAdapter } from "./IamAdapter.js";
import { flociRuntime } from "../floci/runtimeState.js";
class AwsAdapter {
  constructor() {
    this.providerId = "aws";
    this.compute = {
      listInstances: async (sandboxId) => {
        return flociRuntime.listInstances(sandboxId);
      },
      getInstance: async (sandboxId, instanceId) => {
        const instances = flociRuntime.listInstances(sandboxId);
        return instances.find((i) => i.id === instanceId) || null;
      },
      createInstance: async (sandboxId, params) => {
        return flociRuntime.createInstance(sandboxId, {
          name: params.name,
          provider: "aws",
          instanceType: params.instanceType || "t3.micro",
          vpcId: params.vpcId,
          subnetId: params.subnetId,
          imageId: params.imageId || "ami-0c55b159cbfafe1f0",
          tags: params.tags
        });
      },
      startInstance: async (sandboxId, instanceId) => {
        return flociRuntime.updateInstanceStatus(sandboxId, instanceId, "running");
      },
      stopInstance: async (sandboxId, instanceId) => {
        return flociRuntime.updateInstanceStatus(sandboxId, instanceId, "stopped");
      },
      terminateInstance: async (sandboxId, instanceId) => {
        return !!flociRuntime.updateInstanceStatus(sandboxId, instanceId, "terminated");
      }
    };
    this.network = {
      listNetworks: async (sandboxId) => {
        return flociRuntime.listVpcs(sandboxId);
      },
      createNetwork: async (sandboxId, params) => {
        return flociRuntime.createVpc(sandboxId, {
          name: params.name,
          cidrBlock: params.cidrBlock,
          provider: "aws"
        });
      },
      createSubnet: async (sandboxId, params) => {
        return flociRuntime.createSubnet(sandboxId, params);
      },
      createSecurityGroup: async (sandboxId, params) => {
        return flociRuntime.createSecurityGroup(sandboxId, params);
      }
    };
    this.storage = {
      listBuckets: async (sandboxId) => {
        return flociRuntime.listBuckets(sandboxId);
      },
      getBucket: async (sandboxId, bucketName) => {
        return flociRuntime.getBucket(sandboxId, bucketName);
      },
      createBucket: async (sandboxId, params) => {
        return flociRuntime.createBucket(sandboxId, {
          name: params.name,
          region: params.region || "us-east-1",
          provider: "aws",
          versioning: params.versioning,
          blockPublicAccess: params.blockPublicAccess,
          tags: params.tags
        });
      },
      deleteBucket: async (sandboxId, bucketName, force) => {
        return flociRuntime.deleteBucket(sandboxId, bucketName, force);
      },
      putObject: async (sandboxId, bucketName, object) => {
        return flociRuntime.putObject(sandboxId, bucketName, object);
      },
      getObject: async (sandboxId, bucketName, key) => {
        return flociRuntime.getObject(sandboxId, bucketName, key);
      },
      deleteObject: async (sandboxId, bucketName, key) => {
        return flociRuntime.deleteObject(sandboxId, bucketName, key);
      },
      emptyBucket: async (sandboxId, bucketName) => {
        return flociRuntime.emptyBucket(sandboxId, bucketName);
      },
      setBucketPolicy: async (sandboxId, bucketName, policy) => {
        return flociRuntime.setBucketPolicy(sandboxId, bucketName, policy);
      },
      getBucketPolicy: async (sandboxId, bucketName) => {
        return flociRuntime.getBucketPolicy(sandboxId, bucketName);
      },
      deleteBucketPolicy: async (sandboxId, bucketName) => {
        return flociRuntime.deleteBucketPolicy(sandboxId, bucketName);
      },
      setBucketCors: async (sandboxId, bucketName, cors) => {
        return flociRuntime.setBucketCors(sandboxId, bucketName, cors);
      },
      updateBucketProperties: async (sandboxId, bucketName, props) => {
        return flociRuntime.updateBucketProperties(sandboxId, bucketName, props);
      },
      validateBucketName: (name, sandboxId) => {
        return flociRuntime.validateBucketNameGlobally(name, sandboxId);
      },
      setBucketWebsiteConfig: async (sandboxId, bucketName, config) => {
        return flociRuntime.setBucketWebsiteConfig(sandboxId, bucketName, config);
      },
      getBucketWebsiteConfig: async (sandboxId, bucketName) => {
        return flociRuntime.getBucketWebsiteConfig(sandboxId, bucketName);
      },
      deleteBucketWebsiteConfig: async (sandboxId, bucketName) => {
        return flociRuntime.deleteBucketWebsiteConfig(sandboxId, bucketName);
      }
    };
    this.identity = new IamAdapter("aws");
    this.emulatorEndpoint = process.env.FLOCI_AWS_URL || "http://floci-aws:4566";
  }
  async checkHealth() {
    const start = Date.now();
    try {
      return { status: "ONLINE", latencyMs: Math.max(1, Date.now() - start) };
    } catch {
      return { status: "STANDBY", latencyMs: 5 };
    }
  }
}
const awsAdapter = new AwsAdapter();
export {
  AwsAdapter,
  awsAdapter
};
