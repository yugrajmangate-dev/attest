// Validates manifest.yml with the validator bundled in the globally installed Forge CLI.
// Works without `forge login` (unlike `forge lint`).
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const globalRoot = execSync('npm root -g').toString().trim();
const require = createRequire(import.meta.url);
const { validate } = require(join(globalRoot, '@forge/cli/node_modules/@forge/manifest'));

const result = await validate(false, 'manifest.yml');
for (const e of result.errors || []) console.log(`${e.level}: ${e.message}${e.line ? ` (line ${e.line})` : ''}`);
console.log(result.success ? 'manifest.yml is valid' : 'manifest.yml has errors');
process.exit(result.success ? 0 : 1);
