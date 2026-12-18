#!/usr/bin/env node
// Entry point for the standalone Skill. No network modules in this bundle.
import { run } from "./commands.ts";
await run();
