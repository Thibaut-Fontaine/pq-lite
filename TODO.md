# TODO — publishing pq-lite

State as of **2026-12-03**. Code, tests and metadata are done; what remains is
registry work that needs accounts, tokens or keys.

## Done

- [x] Three libraries (Node, Python, Java) + SPEC + cross-language vectors
- [x] Tests: 12 Node, 11 Python, 25 Java checks, 8/8 live interop
- [x] Publishing metadata fixed (npm fields, PEP 639 license, Maven Central POM)
- [x] Artifacts built and validated: `twine check` PASSED, jars compiled (JDK 25)
- [x] npm name moved to `@tibfon/pq-lite` (bare `pq-lite` rejected as too
      similar to `sqlite`)
- [x] `npm publish --access public` accepted with HTTP **202** (queued)

---

## 1. npm — `@tibfon/pq-lite`

- [ ] **Verify it resolves.** Last check: `404` ~5 min after the 202.
      ```
      npm view @tibfon/pq-lite version
      curl -s -o /dev/null -w '%{http_code}\n' https://registry.npmjs.org/@tibfon%2fpq-lite
      ```
- [ ] If still 404 after 24 h, retry once:
      ```
      cd node && npm publish --access public
      ```
- [ ] If it stays 404, open a support ticket at npmjs.com (202 accepted but
      never materialised) — include the publish log
      `~/.npm/_logs/2026-12-03T17_35_19_133Z-debug-0.log`.
- [ ] Confirm the registry tarball contains `LICENSE`, `index.js`, `index.d.ts`.
- [ ] Optional: provenance (`npm publish --provenance`) once there is CI.

**Auth notes:** logged in as `tibfon`; publishing requires a granular token with
**Bypass 2FA** (a plain session token fails with E403).

---

## 2. PyPI — `pq-lite`

Not attempted yet: no token on this machine (`~/.pypirc` absent).

- [ ] Create an API token at https://pypi.org/manage/account/token/ (2FA on).
- [ ] Rehearse on TestPyPI:
      ```
      .venv/bin/twine upload --repository testpypi dist/*
      ```
- [ ] Publish:
      ```
      .venv/bin/twine upload dist/*
      ```
- [ ] Verify in a clean venv:
      ```
      python3 -m venv /tmp/v && /tmp/v/bin/pip install pq-lite
      /tmp/v/bin/python -c "import pq_lite; print(pq_lite.info())"
      ```
- [ ] Optional: Trusted Publishing (OIDC) instead of tokens, needs a workflow.

**Artefacts ready in `dist/`:** `pq_lite-0.1.0-py3-none-any.whl` (4.1 kB),
`pq_lite-0.1.0.tar.gz` (4.9 kB). Version `0.1.0` is still unused.

---

## 3. Maven Central — `io.github.thibautfontaine:pq-lite`

Blocked on three things: no Sonatype account, no Maven, no suitable GPG key
(only an old 2048-bit key `lucky` exists).

- [ ] Register at https://central.sonatype.com (GitHub login).
- [ ] Verify namespace `io.github.thibautfontaine` via the GitHub account.
- [ ] Install Maven (`sudo apt install maven` — system package, needs approval).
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

**Not produced yet:** a signed jar. `./build.sh` compiles classes; `mvn package`
is what produces the shaded-free jar + sources + javadoc + `.asc`.

---

## 4. After the registries land

- [ ] Tag `v0.1.0` and create a GitHub release.
- [ ] Add install badges / registry links to `README.md`.
- [ ] Update package READMEs: they currently say "not yet on npm/PyPI/Maven".
- [ ] Optional CI: run the three test suites + `tools/interop.mjs`.
- [ ] Remember: no registry reuses a version number. Always bump.

---

## Known limitations (documented, not TODOs)

- **Java**: FIPS 204 context strings unsupported by the JDK provider
  (JEP 497 non-goal) — throws `UnsupportedOperationException`.
- **Node → Python private keys**: Node emits expanded PKCS#8, which
  `cryptography` rejects. All other directions work.
- **Out of scope**: hybrid KEM, SLH-DSA, TLS/X.509/CMS integration.
