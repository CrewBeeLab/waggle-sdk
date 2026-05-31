# @waggle-ai/sdk Overview

`@waggle-ai/sdk` is Waggle's public integration contract surface. The implementation starts as a skeleton in this workspace and should be filled from protocol artifacts, not from Waggle core internals.

The repository is a single-package SDK repository. Public source lives directly under `src/`; `packages/` is reserved for a future multi-package split.

The SDK follows the Waggle product positioning baseline: Product Backend owns business data and final writes, Waggle owns Agent runtime governance, Tool Proxy is the only tool-call enforcement exit, and RunPermissionBoundary is the only formal per-run execution boundary. SDK validators intentionally reject deprecated boundary terms, mode-based AgentPackage routing, broad tool buckets, direct business-write grants, and public contracts that try to bypass Tool Proxy.
