# @waggle-ai/sdk

Local working directory for the independent `CrewBeeLab/waggle-ai-sdk` repository.

`@waggle-ai/sdk` is the public developer interface for Waggle. It provides typed client APIs, contracts, schemas, validators, events, tool-provider helpers, webhooks, testing utilities, examples, and documentation.

It does not run agents, enforce final permissions locally, replace Tool Proxy, import Waggle core, or replace Product Backend.

Waggle positioning baseline: Waggle is a product-native Governed Agent Runtime / Agent Control Plane. The SDK mirrors public protocol artifacts for ProductIntegration, AgentPackage, ToolDefinition, RunPermissionBoundary views, events, proposals, validators, and positioning constants; it does not become a runtime, PI wrapper, permission judge, Tool Proxy, or product backend.

The package is intentionally single-package at the repository root: source lives in `src/`, not `packages/sdk/`.
