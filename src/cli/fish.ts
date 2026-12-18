#!/usr/bin/env node
import * as api from "./api.ts";
import { run } from "./commands.ts";
await run(api);
