#!/usr/bin/env node
// Live cross-language exchange: Node <-> Python and Node <-> Java.
// Usage: node tools/interop.mjs   (needs .venv and JDK 24+)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pq from '../node/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = path.join('/tmp/opencode', 'pq-lite-interop');
const PY = path.join(ROOT, '.venv', 'bin', 'python');
const JH = process.env.JAVA25_HOME || path.join(os.homedir(), '.local', 'jdk25');
const JAVA = fs.existsSync(path.join(JH, 'bin', 'java')) ? path.join(JH, 'bin') : '';

let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) failed++;
};

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed:\n${r.stderr || r.stdout}`);
  return (r.stdout || '').trim();
}

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const f = (n) => path.join(TMP, n);
const w = (n, b) => fs.writeFileSync(f(n), b);
const rdf = (n) => fs.readFileSync(f(n));

// --- build the Java peer ------------------------------------------------
const classes = f('classes');
fs.mkdirSync(classes, { recursive: true });
const mainSources = spawnSync('find', [path.join(ROOT, 'java/src/main/java'), '-name', '*.java'], {
  encoding: 'utf8',
}).stdout.trim().split('\n');
const javac = JAVA ? path.join(JAVA, 'javac') : 'javac';
run(javac, ['--release', '24', '-d', classes, ...mainSources]);
run(javac, ['--release', '24', '-cp', classes, '-d', classes, path.join(ROOT, 'tools/InteropPeer.java')]);
const java = (...args) =>
  run(JAVA ? path.join(JAVA, 'java') : 'java', ['-cp', classes, 'InteropPeer', ...args]);
const py = (...args) =>
  run(PY, [path.join(ROOT, 'tools/peer.py'), ...args], {
    env: { ...process.env, PYTHONPATH: path.join(ROOT, 'python/src') },
  });

// --- Node -> Python -----------------------------------------------------
py('kem-keygen', f('a.pub'), f('a.priv'));
{
  const e = pq.kem.encapsulate(rdf('a.pub'));
  w('a.ct', e.ciphertext);
  w('a.ss', e.sharedSecret);
  py('kem-decaps', f('a.priv'), f('a.ct'), f('a.ss.py'));
  check('Node encapsulate -> Python decapsulate', rdf('a.ss').equals(rdf('a.ss.py')));
}

// --- Python -> Node -----------------------------------------------------
{
  const kp = pq.kem.keygen();
  w('b.pub', kp.publicKey);
  w('b.priv', kp.privateKey);
  py('kem-encaps', f('b.pub'), f('b.ct'), f('b.ss'));
  const got = pq.kem.decapsulate(rdf('b.priv'), rdf('b.ct'));
  check('Python encapsulate -> Node decapsulate', got.equals(rdf('b.ss')));
}

// --- signatures Node <-> Python (with context) --------------------------
{
  const ctx = Buffer.from('pq-lite/interop');
  const msg = Buffer.from('signed by python');
  w('c.ctx', ctx);
  w('c.msg', msg);
  py('sig-keygen', f('c.sigpub'), f('c.sigpriv'));
  py('sign', f('c.sigpriv'), f('c.msg'), f('c.ctx'), f('c.sig'));
  check(
    'Python sign -> Node verify (context)',
    pq.sig.verify(rdf('c.sigpub'), msg, rdf('c.sig'), ctx)
  );

  const ds = pq.sig.keygen();
  w('d.sigpub', ds.publicKey);
  const msg2 = Buffer.from('signed by node');
  w('d.msg', msg2);
  w('d.sig', pq.sig.sign(ds.privateKey, msg2, ctx));
  const out = py('verify', f('d.sigpub'), f('d.msg'), f('d.sig'), f('c.ctx'));
  check('Node sign -> Python verify (context)', out === 'true');
}

// --- Node <-> Java (empty context only) ---------------------------------
java('kem-keygen', f('e.pub'), f('e.priv'));
{
  const e = pq.kem.encapsulate(rdf('e.pub'));
  w('e.ct', e.ciphertext);
  w('e.ss', e.sharedSecret);
  java('kem-decaps', f('e.priv'), f('e.ct'), f('e.ss.java'));
  check('Node encapsulate -> Java decapsulate', rdf('e.ss').equals(rdf('e.ss.java')));
}

{
  const kp = pq.kem.keygen();
  w('j.pub', kp.publicKey);
  w('j.priv', kp.privateKey);
  java('kem-encaps', f('j.pub'), f('j.ct'), f('j.ss'));
  const got = pq.kem.decapsulate(rdf('j.priv'), rdf('j.ct'));
  check('Java encapsulate -> Node decapsulate', got.equals(rdf('j.ss')));
}

{
  const empty = Buffer.alloc(0);
  java('sig-keygen', f('g.pub'), f('g.priv'));
  w('g.empty', empty);
  const msg = Buffer.from('signed by java');
  w('g.msg', msg);
  java('sign', f('g.priv'), f('g.msg'), f('g.empty'), f('g.sig'));
  check('Java sign -> Node verify', pq.sig.verify(rdf('g.pub'), msg, rdf('g.sig')));

  const ds = pq.sig.keygen();
  w('g.pub.node', ds.publicKey);
  const msg2 = Buffer.from('signed by node');
  w('h.msg', msg2);
  w('h.sig', pq.sig.sign(ds.privateKey, msg2));
  const out = java('verify', f('g.pub.node'), f('h.msg'), f('h.sig'), f('g.empty'));
  check('Node sign -> Java verify', out === 'true');
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall interop checks passed');
process.exit(failed ? 1 : 0);
