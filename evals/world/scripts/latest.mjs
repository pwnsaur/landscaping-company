/**
 * One address for whatever is being worked on: http://localhost:4040
 *
 *   npm run latest              run it here, until Ctrl+C
 *   npm run latest:prod         the same folder as a production build: http://localhost:4001
 *
 * The server itself is in `site-tools`.
 */
import { spawnSync } from 'node:child_process';

process.exitCode = spawnSync('site-tools', ['latest', ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1;
