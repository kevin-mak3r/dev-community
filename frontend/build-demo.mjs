import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const result = spawnSync(process.execPath,[next,"build","--webpack"],{
  stdio:"inherit",env:{...process.env,NEXT_PUBLIC_DEMO:"true",NEXT_TELEMETRY_DISABLED:"1"}
});
process.exitCode=result.status??1;
