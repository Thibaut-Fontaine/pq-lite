# TODO — publishing pq-lite

State as of **2026-12-04**. Code, tests and metadata are done. The packages are
now per language: `@tibfon/pq-lite-node`, `pq-lite-python` and
`io.github.thibautfontaine:pq-lite-java`, all at `0.1.0`. npm and PyPI are
published. Maven Central is blocked on Sonatype credentials and a usable signing
key; GitHub Packages is blocked (no `write:packages`).

## Done

- [x] Three libraries (Node, Python, Java) + SPEC + cross-language vectors
- [x] Tests: 12 Node, 11 Python, 25 Java checks, 8/8 live interop
- [x] Publishing metadata fixed (npm fields, PEP 639 license, Maven Central POM)
- [x] Artifacts built and validated: `twine check` PASSED, jars compiled (JDK 25)
- [x] npm name moved to `@tibfon/pq-lite` (bare `pq-lite` rejected as too
      similar to `sqlite`)
- [x] npm **published and verified**: `@tibfon/pq-lite@0.1.0` resolves on the
      public registry, 5 files, install smoke-tested
- [x] npm package renamed to `@tibfon/pq-lite-node` so each language is a
      clearly distinct library
- [x] npm **published and verified**: `@tibfon/pq-lite-node@0.1.0` is live
      (5 files, install smoke-tested); `@tibfon/pq-lite@0.1.0` is deprecated
      with "Renamed to @tibfon/pq-lite-node"
- [x] PyPI **published and verified**: `pq-lite-python==0.1.0`, uploaded
      2026-12-04; see §2
- [x] Three per-language GitHub Releases (`node-v0.1.0`, `python-v0.1.0`,
      `java-v0.1.0`) with the wheel, sdist and jars attached; the combined
      `v0.1.0` release and tag were removed
- [x] Per-language documentation: `docs/node.md`, `docs/python.md`,
      `docs/java.md`

---

## 1. npm — `@tibfon/pq-lite-node` — PUBLISHED

`@tibfon/pq-lite-node@0.1.0` is live on the public registry. The previous name
`@tibfon/pq-lite@0.1.0` is deprecated in favour of it:

```
npm deprecate @tibfon/pq-lite@0.1.0 "Renamed to @tibfon/pq-lite-node"
```

- [x] Publish `@tibfon/pq-lite-node@0.1.0`.
- [x] Verify it resolves: `npm view @tibfon/pq-lite-node version` → `0.1.0`.
- [x] Confirm the tarball contents: 5 files, including `LICENSE`, `index.js`,
      `index.d.ts`.
- [x] Install smoke-test: `npm install @tibfon/pq-lite-node`.
- [x] Deprecate `@tibfon/pq-lite@0.1.0` with the message above.
- [ ] Optional: provenance (`npm publish --provenance`) once there is CI.

**Auth notes:** published as `tibfon` with a granular token carrying
**Bypass 2FA** (a plain session token fails with E403).

---

## 2. PyPI — `pq-lite-python` — PUBLISHED

Distribution `pq-lite-python==0.1.0`, uploaded 2026-12-04. The import name stays
`pq_lite`.

- [x] Wheel 4254 B, sdist 4959 B; both `twine check` PASSED.
- [x] `https://pypi.org/pypi/pq-lite-python/json` returns 200.
- [x] Verified with `pip install pq-lite-python==0.1.0` in a clean venv:
      ML-KEM-768 roundtrip and ML-DSA-65 sign/verify OK.
- [ ] Optional: Trusted Publishing (OIDC) instead of tokens, needs a workflow.

**Artefacts:** `pq_lite_python-0.1.0-py3-none-any.whl` (4254 B) and
`pq_lite_python-0.1.0.tar.gz` (4959 B), built with
`.venv/bin/python -m build python/`.

**Token:** stored in `.env` (gitignored, mode 600). Never commit it.

---

## 3. Maven Central — `io.github.thibautfontaine:pq-lite-java` — BLOCKED (Sonatype credentials + signing key)

Blocked on two things: no Sonatype Central account/credentials, and no usable
GPG signing key (only an old 2048-bit key `lucky` exists). Build tooling is
available locally — Maven at `~/.local/apache-maven` and JDK 25 at
`~/.local/jdk25` — and `mvn -B -DskipTests package` already produces the jar,
sources and javadoc.

- [ ] Register at https://central.sonatype.com (GitHub login).
- [ ] Verify namespace `io.github.thibautfontaine` via the GitHub account.
- [ ] Create a dedicated GPG key, publish it to keyservers:
      ```
      gpg --quick-generate-key "Thibaut Fontaine <…>" rsa4096 sign 0
      gpg --keyserver keyserver.ubuntu.com --send-keys <KEY_ID>
      ```
- [ ] Add `~/.m2/settings.xml` with a server `central` (username + token from
      the Portal).
- [ ] Deploy (staged, `autoPublish=false`):
      ```
      cd java && mvn deploy
      ```
- [ ] Release the staged bundle manually in the Central Portal UI.
- [ ] Verify: `https://repo1.maven.org/maven2/io/github/thibautfontaine/pq-lite-java/`

**Not produced yet:** a signed jar. `mvn package` produces
`target/pq-lite-java-0.1.0.jar` + sources + javadoc; the `.asc` signatures need
the new GPG key.

---

## 4. After the registries land

- [ ] Add install badges / registry links to `README.md`.
- [x] Package READMEs link to the per-language guides in `docs/`.
- [ ] Optional CI: run the three test suites + `tools/interop.mjs`.
- [ ] Remember: no registry reuses a version number. Always bump.

---

## Known limitations (documented, not TODOs)

- **Java**: FIPS 204 context strings unsupported by the JDK provider
  (JEP 497 non-goal) — throws `UnsupportedOperationException`.
- **Node → Python private keys**: Node emits expanded PKCS#8, which
  `cryptography` rejects. All other directions work.
- **Out of scope**: hybrid KEM, SLH-DSA, TLS/X.509/CMS integration.
