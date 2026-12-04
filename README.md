# pq-lite

**Lightweight post-quantum cryptography libraries for Node.js, Python and Java.**

Post-quantum cryptography is cryptography that survives quantum computers. The
RSA, ECDH and ECDSA we use today will be broken by a sufficiently large quantum
computer, and traffic recorded now can be decrypted later ("harvest now, decrypt
later"). pq-lite gives you the two NIST standards that replace them:

- **ML-KEM** (FIPS 203) — post-quantum key encapsulation, to agree on a shared secret
- **ML-DSA** (FIPS 204) — post-quantum digital signatures, to prove authenticity

Same API. Same behaviour. Three separate libraries, one per language:

| Language | Package | Install |
|---|---|---|
| Node.js | `@tibfon/pq-lite-node` | `npm install @tibfon/pq-lite-node` |
| Python | `pq-lite-python` (import `pq_lite`) | `pip install pq-lite-python` |
| Java | `io.github.thibautfontaine:pq-lite-java` | build from source (below) |

## Documentation

- [Node.js guide](docs/node.md) — install, quick start, API and formats for `@tibfon/pq-lite-node`.
- [Python guide](docs/python.md) — install, quick start, API and formats for `pq-lite-python`.
- [Java guide](docs/java.md) — install, quick start, API and formats for `pq-lite-java`.

Each language is its own package, versioned together at `0.1.0`. Python is
published on PyPI (`pip install pq-lite-python`); Java is not yet on Maven
Central — use the release jars or build from source.

## Lightweight by construction

There is no cryptography in this repository. Each library is about 200 lines
that call the post-quantum engine already built into the platform:

| Library | Post-quantum engine | Runtime | Dependency |
|---|---|---|---|
| `node/` | OpenSSL 3.5 inside `node:crypto` | Node 24.7+ | **none** |
| `python/` | `cryptography` (AWS-LC / OpenSSL 3.5) | Python 3.9+ | one wheel |
| `java/` | JDK providers (JEP 496 / JEP 497) | JDK 24+ | **none** |

No native build. No bindings, no FFI, no vendored C. No services, no accounts.

## API

Seven functions, identical in all three libraries:

```
info()

kem.keygen(alg = "ML-KEM-768")           -> { publicKey, privateKey }
kem.encapsulate(publicKey)               -> { sharedSecret, ciphertext }
kem.decapsulate(privateKey, ciphertext)  -> sharedSecret

sig.keygen(alg = "ML-DSA-65")            -> { publicKey, privateKey }
sig.sign(privateKey, message, context?)  -> signature
sig.verify(publicKey, message, signature, context?) -> boolean
```

Post-quantum algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`,
`ML-DSA-87`.

## Node — `@tibfon/pq-lite-node`

Requires **Node 24.7+** (OpenSSL 3.5).

```bash
npm install @tibfon/pq-lite-node
```

```js
const pq = require('@tibfon/pq-lite-node');

const kp = pq.kem.keygen();                 // ML-KEM-768
const { sharedSecret, ciphertext } = pq.kem.encapsulate(kp.publicKey);
const secret = pq.kem.decapsulate(kp.privateKey, ciphertext);

const signer = pq.sig.keygen();             // ML-DSA-65
const sig = pq.sig.sign(signer.privateKey, Buffer.from('hello'));
pq.sig.verify(signer.publicKey, Buffer.from('hello'), sig); // true
```

## Python — `pq-lite-python`

Requires **Python 3.9+** and **`cryptography >= 48`**. The distribution is
`pq-lite-python`; the import name is still `pq_lite`.

```bash
pip install pq-lite-python
```

```python
import pq_lite

kp = pq_lite.kem.keygen()                   # ML-KEM-768
out = pq_lite.kem.encapsulate(kp["publicKey"])
secret = pq_lite.kem.decapsulate(kp["privateKey"], out["ciphertext"])

signer = pq_lite.sig.keygen()               # ML-DSA-65
sig = pq_lite.sig.sign(signer["privateKey"], b"hello")
pq_lite.sig.verify(signer["publicKey"], b"hello", sig)  # True
```

## Java — `io.github.thibautfontaine:pq-lite-java`

Requires **JDK 24+**. No extra dependency. The Java package stays
`io.github.thibautfontaine.pqlite`.

`pq-lite-java` is not yet on Maven Central; until it is, build it from source
with `mvn package` or use the jars attached to the
[`java-v0.1.0` release](https://github.com/Thibaut-Fontaine/pq-lite/releases/tag/java-v0.1.0).

```xml
<dependency>
  <groupId>io.github.thibautfontaine</groupId>
  <artifactId>pq-lite-java</artifactId>
  <version>0.1.0</version>
</dependency>
```

```java
import io.github.thibautfontaine.pqlite.PqLite;

var kp = PqLite.kemKeygen();                // ML-KEM-768
var e = PqLite.kemEncapsulate(kp.publicKey());
byte[] secret = PqLite.kemDecapsulate(kp.privateKey(), e.ciphertext());

var signer = PqLite.sigKeygen();            // ML-DSA-65
byte[] sig = PqLite.sigSign(signer.privateKey(), "hello".getBytes());
PqLite.sigVerify(signer.publicKey(), "hello".getBytes(), sig); // true
```

## Wire formats

| Value | Encoding |
|---|---|
| public key | X.509 SubjectPublicKeyInfo, DER |
| private key | PKCS#8, DER |
| ciphertext / signature / shared secret | raw FIPS bytes |

Public keys, ciphertexts and signatures move freely between the three languages.
Private keys are portable in every direction **except Node → Python** (Node
emits the expanded PKCS#8 form that `cryptography` rejects). See
[`SPEC.md`](SPEC.md) §3.

## Behaviour

- `decapsulate` never reports failure — FIPS 203 implicit rejection returns a
  pseudorandom secret for an invalid ciphertext.
- `verify` returns `false`, never throws on a bad signature.
- Signing is hedged (randomized), as FIPS 204 specifies.
- Context strings are supported everywhere **except Java**, where the JDK
  provider does not implement them (JEP 497 non-goal). Java throws on a
  non-empty context instead of silently producing an unverifiable signature.

## Testing

```
cd node   && node --test
cd python && PYTHONPATH=src python -m unittest discover -s tests -v
cd java   && ./build.sh test
node tools/interop.mjs        # live Node <-> Python <-> Java exchange
node tools/gen-vectors.mjs    # regenerate vectors/v1
```

`vectors/v1/` holds fixtures generated by the Node implementation and verified
independently by the Python and Java suites.

## License

MIT
