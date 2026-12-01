import { IamAdapter } from "./IamAdapter.js";
import { flociRuntime } from "../floci/runtimeState.js";
class OciAdapter {
  constructor() {
    this.providerId = "oci";
    this.compute = {
      listInstances: async (sandboxId) => {
        return flociRuntime.listInstances(sandboxId);
      },
      getInstance: async (sandboxId, instanceId) => {
        return flociRuntime.listInstances(sandboxId).find((i) => i.id === instanceId) || null;
      },
      createInstance: async (sandboxId, params) => {
        return flociRuntime.createInstance(sandboxId, {
          name: params.name,
          provider: "oci",
          instanceType: params.instanceType || "VM.Standard.E4.Flex",
          vpcId: params.vpcId,
          subnetId: params.subnetId,
          imageId: params.imageId || "ocid1.image.oc1.iad.oraclelinux8",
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
          provider: "oci"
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
          region: params.region || "us-ashburn-1",
          provider: "oci",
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
      updateBucketProperties: async (sandboxId, bucketName, props) => {
        return flociRuntime.updateBucketProperties(sandboxId, bucketName, props);
      },
      validateBucketName: (name, sandboxId) => {
        return flociRuntime.validateBucketNameGlobally(name, sandboxId);
      }
    };
    this.identity = new IamAdapter("oci");
    this.emulatorEndpoint = process.env.FLOCI_OCI_URL || "http://floci-oci:4599";
  }
  async checkHealth() {
    const start = Date.now();
    return { status: "ONLINE", latencyMs: Math.max(1, Date.now() - start) };
  }
}
const ociAdapter = new OciAdapter();
export {
  OciAdapter,
  ociAdapter
};
