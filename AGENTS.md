# AGENTS.md — pq-lite

Working mode: **Minimum** (2026-12-03)
Owner: Thibaut Fontaine

## What this repo is

Three thin libraries (Node, Python, Java) exposing the same 7 functions over the
post-quantum algorithms standardized in FIPS 203 (ML-KEM) and FIPS 204 (ML-DSA).

**There is no cryptography in this repository.** Every function delegates to the
platform's first-party implementation. If you find yourself writing lattice math,
NTT, SHAKE, or a random generator here, stop — it is out of scope.

## Non-negotiable invariants

1. **Same semantics in all three languages.** Any API change lands in
   `SPEC.md` first, then all three implementations and their tests.
2. **No runtime dependencies** beyond the standard library / `cryptography`.
   Java: only `java.*` and `javax.crypto.*` — no Bouncy Castle at runtime.
3. **Formats are frozen** (see `SPEC.md`): public key = SPKI DER, private key =
   PKCS#8 DER, ciphertext/signature/shared secret = raw FIPS bytes.
4. **`decapsulate` never reports failure** (ML-KEM implicit rejection).
   **`verify` returns `false`**, it does not throw.
5. **No new algorithms** without a spec change: v1 is ML-KEM-768/1024 and
   ML-DSA-44/65/87 only. ML-KEM-512 is not in the portable set (pyca/cryptography
   does not ship it).

## File scope

```
SPEC.md                     normative contract
node/                       Node >= 24.7, npm package @tibfon/pq-lite-node
python/                     Python >= 3.9, cryptography >= 48, dist pq-lite-python (import pq_lite)
java/                       JDK >= 24, io.github.thibautfontaine:pq-lite-java
vectors/                    cross-language fixtures (generated)
tools/gen-vectors.mjs       regenerates vectors/ from the Node implementation
tools/interop.mjs           live Node <-> Python <-> Java exchange test
```

## Test commands

```
(cd node && node --test)
(cd python && PYTHONPATH=src ../.venv/bin/python -m unittest discover -s tests -v)
(cd java && ./build.sh test)
node tools/interop.mjs
```

`tools/interop.mjs` requires `~/.local/jdk25/bin/java` (or `JAVA25_HOME`).
Never commit `.venv/`, `node_modules/`, `.deps/`, or build output.

## Review gate (Minimum mode)

One branch per task. The author does not self-merge into `main`; a change needs a
second reader who did not write it. The initial scaffold was merged by the owner
directly, on explicit instruction, and is exempt.

## Scope discipline

The task is the boundary. Do not add algorithms, protocols (TLS/X.509/CMS/JOSE),
hybrid combiners, key derivation, AEAD, or "helpful" extras without an explicit
request. Ask before any change that alters the public API or the byte formats.
