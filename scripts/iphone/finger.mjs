/**
 * The finger on the phone: a small app (`app/`) that Xcode builds, puts on the phone and keeps running.
 * It takes jobs from a file the Mac copies into its folder and answers with a printed line.
 */
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const APP = fileURLToPath(new URL('./app', import.meta.url));
const APP_ID = 'lv.brasika.hand.xctrunner';

/** Pictures, films and the built app. Not in git. */
export const OUT = path.resolve('.iphone');
const BUILD = path.join(OUT, 'build');
const PRODUCTS = path.join(BUILD, 'Build/Products');

/** `xcode-select` points at the command line tools on this Mac, which know nothing of phones. */
export const XCODE = { ...process.env, DEVELOPER_DIR: '/Applications/Xcode.app/Contents/Developer' };

/** `what` is one of its commands (`process launch`). Its options come last: some commands pass on all that follows a name. */
export const devicectl = (phone, what, ...args) =>
  run('xcrun', ['devicectl', 'device', ...what.split(' '), '--device', phone, '--quiet', ...args], { env: XCODE });

/** What Xcode says when something has to be done, what that is, and whether trying again is enough once it is. */
const HELP = [
  [/not trusted/i, 'On the phone: Settings → General → VPN & Device Management → trust the developer.', true],
  [/Guided Access active|device (is|was) locked|unlock/i, 'Unlock the phone and keep it unlocked.', true],
  [/Developer Mode/i, 'On the phone: Settings → Privacy & Security → Developer Mode.'],
  [/No Accounts|no signing certificate|No profiles/i, 'On the Mac: Xcode → Settings → Accounts, sign in again.'],
];

const explain = (log) => {
  const [, help, passing = false] = HELP.find(([sign]) => sign.test(log)) ?? [];
  const said = log.split('\n').filter((line) => /error:|encountered an error|failed/i.test(line)).slice(0, 4);
  const text = [help ?? 'Xcode could not do it:', ...said.map((line) => `  ${line.trim().slice(0, 300)}`)].join('\n');
  return Object.assign(new Error(text), { help, passing });
};

export const findPhone = async () => {
  mkdirSync(OUT, { recursive: true });
  const list = path.join(OUT, 'devices.json');
  await run('xcrun', ['devicectl', 'list', 'devices', '--quiet', '--json-output', list], { env: XCODE }).catch(() => {
    throw new Error('Xcode is needed, in /Applications.');
  });
  const { devices } = JSON.parse(readFileSync(list, 'utf8')).result;
  rmSync(list);
  const phone = devices.find(
    ({ hardwareProperties: made, connectionProperties: connection }) =>
      made.platform === 'iOS' && made.reality === 'physical' && connection.transportType === 'wired'
  );
  if (!phone) throw new Error('No iPhone on the cable. Connect it, unlock it and trust this Mac.');
  return { id: phone.hardwareProperties.udid, name: phone.hardwareProperties.marketingName };
};

/** The team that signs the app, read from the certificate in the keychain so that it isn't in the repository. */
const signingTeam = async () => {
  const { stdout: certificate } = await run('security', ['find-certificate', '-c', 'Apple Development', '-p']).catch(() => {
    throw new Error('No "Apple Development" certificate in the keychain. Xcode → Settings → Accounts makes one.');
  });
  const reading = run('openssl', ['x509', '-noout', '-subject', '-nameopt', 'multiline']);
  reading.child.stdin.end(certificate);
  const { stdout: subject } = await reading;
  const team = /organizationalUnitName\s*=\s*(\S+)/.exec(subject)?.[1];
  if (!team) throw new Error('The certificate names no team.');
  return team;
};

const testRun = () => {
  try {
    const file = readdirSync(PRODUCTS).find((name) => name.endsWith('.xctestrun'));
    return file && path.join(PRODUCTS, file);
  } catch {
    return undefined; // never built
  }
};

const newestSource = () =>
  Math.max(...readdirSync(APP, { recursive: true }).map((file) => statSync(path.join(APP, file)).mtimeMs));

/** Xcode at work. It must not go on without this script: nobody could end it. */
let xcode;
process.on('exit', () => xcode?.kill());

export const buildFinger = async (phone) => {
  const built = testRun();
  if (built && statSync(built).mtimeMs > newestSource()) return;
  rmSync(PRODUCTS, { recursive: true, force: true });
  const args = ['build-for-testing', '-project', path.join(APP, 'Hand.xcodeproj'), '-scheme', 'Hand'];
  const signing = ['-allowProvisioningUpdates', `DEVELOPMENT_TEAM=${await signingTeam()}`];
  const building = run('xcodebuild', [...args, '-destination', `id=${phone}`, '-derivedDataPath', BUILD, ...signing], {
    env: XCODE,
    maxBuffer: 64 * 1024 * 1024,
  });
  xcode = building.child;
  await building.catch(({ stdout = '', stderr = '' }) => {
    throw explain(stdout + stderr);
  });
  // Xcode asks for a kind of installation that only Apple's own phones allow.
  await run('/usr/libexec/PlistBuddy', ['-c', 'Delete :TestConfigurations:0:TestTargets:0:DSTROOTPath', testRun()]).catch(
    () => {} // it wasn't there
  );
};

export const startFinger = async (phone) => {
  const jobFile = path.join(OUT, 'job.json');
  const waiting = new Map();
  let lastId = Date.now() % 1e9;
  let stopped = false;

  /** Settles when the app is there, or when Xcode gives up. */
  const work = () =>
    new Promise((resolve, reject) => {
      let log = '';
      let wasThere = false;
      const results = path.join(BUILD, 'result.xcresult');
      rmSync(results, { recursive: true, force: true });
      const args = ['test-without-building', '-xctestrun', testRun(), '-destination', `id=${phone}`];
      xcode = spawn('xcodebuild', [...args, '-resultBundlePath', results], { env: XCODE });
      const hear = (line) => {
        const said = /HAND (ey[\w+/=]+)/.exec(line)?.[1];
        if (!said) {
          log = `${log}${line}\n`.slice(-20_000);
          return;
        }
        const { id, ready, ...answer } = JSON.parse(Buffer.from(said, 'base64').toString());
        if (ready) {
          wasThere = true;
          resolve();
        } else waiting.get(id)?.(answer);
      };
      createInterface({ input: xcode.stdout }).on('line', hear);
      createInterface({ input: xcode.stderr }).on('line', hear);
      xcode.on('exit', () => {
        // A start that failed is for the caller to try again. One that ends after a while is only the end of its shift.
        if (!wasThere) reject(explain(log));
        else if (!stopped && Date.now() - began > 60_000) begin().catch((error) => console.error(error.message));
      });
    });

  let began = 0;
  const begin = () => {
    began = Date.now();
    return work();
  };
  await begin();

  return {
    /** One job at a time: the next one replaces the file. */
    do: async (job, wait = 25_000) => {
      const id = ++lastId;
      const done = new Promise((resolve) => waiting.set(id, resolve));
      writeFileSync(jobFile, JSON.stringify({ ...job, id }));
      const folder = ['--domain-type', 'appDataContainer', '--domain-identifier', APP_ID];
      const late = { error: `The finger did not answer (${job.do}). Is the phone locked?` };
      let timer;
      try {
        await devicectl(phone, 'copy to', ...folder, '--source', jobFile, '--destination', 'Documents/job.json');
        return await Promise.race([done, new Promise((resolve) => (timer = setTimeout(resolve, wait, late)))]);
      } catch (error) {
        return { error: String(error.stderr || error.message).slice(0, 400) };
      } finally {
        clearTimeout(timer);
        waiting.delete(id);
      }
    },
    /** Ends the app and takes it off the phone, unless it is to `keep`. */
    stop: async ({ keep }) => {
      stopped = true;
      if (xcode.exitCode === null && xcode.signalCode === null) {
        xcode.kill();
        await Promise.race([once(xcode, 'exit'), new Promise((resolve) => setTimeout(resolve, 5000))]);
      }
      if (!keep) await devicectl(phone, 'uninstall app', APP_ID);
    },
  };
};
