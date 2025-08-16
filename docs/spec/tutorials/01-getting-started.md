# Getting Started with GenX

<!-- markdownlint-disable MD033 -->

[<sup>Docs</sup>](../../../.github/README.md) <sup>»</sup> [<sup>Specs</sup>](../../index.md) <sup>›</sup> [<sup>Tutorials</sup>](../../index.md)<sup>: _Getting Started_</sup>

This tutorial guides you through installing GenX and making your first imports.

## Installation

Install GenX using your preferred package manager:

```bash
# Using npm
npm install genx

# Using yarn
yarn add genx
```

## Importing Modules

Once installed, import modules directly into your project. GenX's modular design allows you to import only necessary functionalities, keeping your bundle size small.

Here are some import examples:

```javascript
import { pool, AsyncQueue } from "genx/async";
import { LRUCache } from "genx/core";
import { createReactiveState } from "genx/state";
import { CircuitBreaker } from "genx/resilience";
```

Each module is exposed under the `genx/` namespace, followed by the module name. This clear path structure simplifies locating and importing specific tools.

## What's Next?

Now that GenX is installed and you know how to import modules, explore its various functionalities:

- **How-to Guides:** For practical, step-by-step solutions to common problems, see our [How-to Guides](../how-to-guides/index.md).
- **Reference:** For detailed information on each module and its APIs, refer to the [Reference section](../reference/index.md).
- **Explanation:** To understand GenX's core concepts and design philosophy, visit the [Explanation section](../explanation/index.md).
