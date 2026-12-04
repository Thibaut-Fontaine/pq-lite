# TODO — publishing pq-lite

State as of **2026-12-04**. Code, tests and metadata are done. npm is live;
PyPI and Maven Central are still blocked on tokens/credentials and keys.

## Done

- [x] Three libraries (Node, Python, Java) + SPEC + cross-language vectors
- [x] Tests: 12 Node, 11 Python, 25 Java checks, 8/8 live interop
- [x] Publishing metadata fixed (npm fields, PEP 639 license, Maven Central POM)
- [x] Artifacts built and validated: `twine check` PASSED, jars compiled (JDK 25)
- [x] npm name moved to `@tibfon/pq-lite` (bare `pq-lite` rejected as too
      similar to `sqlite`)
- [x] npm **published and verified**: `@tibfon/pq-lite@0.1.0` resolves on the
      public registry, 5 files, install smoke-tested
- [x] GitHub Release `v0.1.0` created with the wheel, sdist and three jars
      attached

---

## 1. npm — `@tibfon/pq-lite` — PUBLISHED

- [x] `@tibfon/pq-lite@0.1.0` resolves on the public registry
      (`npm view @tibfon/pq-lite version` → `0.1.0`).
- [x] Registry tarball verified: 5 files, including `LICENSE`, `index.js`,
      `index.d.ts`.
- [x] Install smoke-tested: `npm install @tibfon/pq-lite`.
- [ ] Optional: provenance (`npm publish --provenance`) once there is CI.

**Auth notes:** published as `tibfon` with a granular token carrying
**Bypass 2FA** (a plain session token fails with E403).

---

## 2. PyPI — `pq-lite` — BLOCKED (no token)

Blocked: no PyPI API token on this machine (`~/.pypirc` absent). The wheel and
sdist are already built and `twine check` passes.

- [ ] Create an API token at https://pypi.org/manage/account/token/ (2FA on).
- [ ] Rehearse on TestPyPI:
      ```
      .venv/bin/twine upload --repository testpypi dist/pq_lite-0.1.0*
      ```
- [ ] Publish:
      ```
      .venv/bin/twine upload dist/pq_lite-0.1.0*
      ```
- [ ] Verify in a clean venv:
      ```
      python3 -m venv /tmp/v && /tmp/v/bin/pip install pq-lite
      /tmp/v/bin/python -c "import pq_lite; print(pq_lite.info())"
      ```
- [ ] Optional: Trusted Publishing (OIDC) instead of tokens, needs a workflow.

**Artefacts ready in `dist/`:** `pq_lite-0.1.0-py3-none-any.whl` (4.2 kB),
`pq_lite-0.1.0.tar.gz` (4.9 kB). Version `0.1.0` is still unused.

---

## 3. Maven Central — `io.github.thibautfontaine:pq-lite` — BLOCKED (Sonatype credentials + signing key)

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
- [ ] Verify: `https://repo1.maven.org/maven2/io/github/thibautfontaine/pq-lite/`

**Not produced yet:** a signed jar. `mvn package` produces the jar + sources +
javadoc; the `.asc` signatures need the new GPG key.

---

## 4. After the registries land

- [ ] Add install badges / registry links to `README.md`.
- [ ] Update package READMEs: the Python and Java packages still say "not yet
      published" (npm is now live).
- [ ] Optional CI: run the three test suites + `tools/interop.mjs`.
- [ ] Remember: no registry reuses a version number. Always bump.

---

## Known limitations (documented, not TODOs)

- **Java**: FIPS 204 context strings unsupported by the JDK provider
  (JEP 497 non-goal) — throws `UnsupportedOperationException`.
- **Node → Python private keys**: Node emits expanded PKCS#8, which
  `cryptography` rejects. All other directions work.
- **Out of scope**: hybrid KEM, SLH-DSA, TLS/X.509/CMS integration.
