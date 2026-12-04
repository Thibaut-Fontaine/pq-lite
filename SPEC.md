# pq-lite — specification v1

Status: stable · Version: 0.1.0

A single API, implemented three times, over the NIST post-quantum standards.

- **ML-KEM** — FIPS 203, key encapsulation (replaces ECDH/RSA key transport)
- **ML-DSA** — FIPS 204, digital signatures (replaces ECDSA/Ed25519/RSA)

The library is a *façade*. It defines no algorithms and contains no cryptography.
Each implementation calls the platform engine:

| Language | Engine | Minimum |
|---|---|---|
| Node | OpenSSL 3.5 via `node:crypto` | Node 24.7.0 |
| Python | `cryptography` (AWS-LC / OpenSSL 3.5) | Python 3.9, `cryptography>=48` |
| Java | `SunJCE`/`SUN` (JEP 496, JEP 497) | JDK 24 |

## 1. Portable algorithm set

| Identifier | Standard | Public key | Private key¹ | Ciphertext / Signature |
|---|---|---|---|---|
| `ML-KEM-768` (default) | FIPS 203 | 1184 | 64 | 1088 |
| `ML-KEM-1024` | FIPS 203 | 1568 | 64 | 1568 |
| `ML-DSA-44` | FIPS 204 | 1312 | 32 | 2420 |
| `ML-DSA-65` (default) | FIPS 204 | 1952 | 32 | 3309 |
| `ML-DSA-87` | FIPS 204 | 2592 | 32 | 4627 |

¹ The private-key *seed* encoded inside PKCS#8. The DER container is larger.
Raw public-key and ciphertext/signature sizes are the FIPS values, exactly.

`ML-KEM-512` is deliberately excluded: `cryptography` does not expose it, so it
cannot be part of a portable API. Use the backend directly if you need it.

## 2. Functions

Seven functions. No options objects, no builder, no configuration.

```
info()                                   -> Info

kem.keygen(alg = "ML-KEM-768")           -> { publicKey, privateKey }
kem.encapsulate(publicKey)               -> { sharedSecret, ciphertext }
kem.decapsulate(privateKey, ciphertext)  -> sharedSecret

sig.keygen(alg = "ML-DSA-65")            -> { publicKey, privateKey }
sig.sign(privateKey, message, context)   -> signature
sig.verify(publicKey, message, signature, context) -> boolean
```

`context` defaults to the empty byte string.

`Info` = `{ name, version, kem: string[], sig: string[], defaultKem, defaultSig }`.

### Semantics

- `kem.encapsulate` derives a fresh 32-byte secret and returns it with the
  ciphertext that carries it to the private-key holder.
- `kem.decapsulate` **must not report failure**. FIPS 203 specifies implicit
  rejection: an invalid ciphertext yields a pseudorandom secret of the correct
  length. Implementations must preserve that behaviour, not throw.
- `sig.sign` is hedged (randomized), as specified. Signatures are not
  reproducible; only verification is.
- `sig.verify` returns `false` for any invalid signature. It throws only if the
  public key itself cannot be parsed.
- `context` is the FIPS 204 context string (0–255 bytes). Both sides must use
  the same value.

## 3. Byte formats (frozen)

| Value | Encoding |
|---|---|
| public key | X.509 `SubjectPublicKeyInfo`, DER |
| private key | PKCS#8 `PrivateKeyInfo`, DER |
| ciphertext | raw, fixed length per algorithm |
| signature | raw, fixed length per algorithm |
| shared secret | raw, 32 bytes |
| message / context | raw bytes |

PKCS#8 private keys come in two encodings:

- **seed form** — the `privateKey` OCTET STRING carries the 32-byte (ML-DSA) or
  64-byte (ML-KEM) FIPS seed. Emitted by JDK 25 and `cryptography`.
- **expanded form** — it carries the full expanded private key. Emitted by
  Node/OpenSSL.

Portability measured on this repo (see `tools/interop.mjs`):

| Exported by | Node reads | Python reads | Java reads |
|---|---|---|---|
| Node (expanded) | ✓ | **✗** | ✓ |
| Python (seed) | ✓ | ✓ | ✓ |
| Java (seed) | ✓ | ✓ | ✓ |

`cryptography` rejects the expanded encoding (`ASN.1 parsing error`). So a
private key generated in Node cannot be imported by the Python library; every
other direction works. **Public keys, ciphertexts, signatures and shared
secrets are fully portable** — only private-key *storage* is affected.

If a private key must move between Node and Python, generate it with Python or
Java, or re-encode it as seed form. Node always emits the expanded form.

## 4. Errors

| Condition | Behaviour |
|---|---|
| unknown algorithm name | throw / raise |
| malformed public key | throw / raise |
| malformed private key | throw / raise |
| ciphertext of wrong length | throw / raise (programming error) |
| ciphertext invalid but correct length | return pseudorandom secret |
| invalid signature | return `false` |
| context > 255 bytes | throw / raise |
| non-empty context on Java | `UnsupportedOperationException` (see §6) |

## 5. Interoperability

Public keys, ciphertexts, signatures and shared secrets are portable across all
three implementations. Proven by `vectors/` (static) and `tools/interop.mjs`
(live exchange).

## 6. Known limitation: Java context strings

JEP 497 lists application context strings as an explicit **non-goal**: the JDK
provider always signs with the empty context. `pq-lite` therefore rejects a
non-empty `context` on Java with `UnsupportedOperationException` rather than
silently producing a signature that other stacks cannot verify.

If you need context strings on Java, register Bouncy Castle 1.87+ as a provider
and use `ContextParameterSpec` directly; `pq-lite` targets the zero-dependency
JDK provider.

## 7. Versioning

`0.x` — the API and formats may change. The version reported by `info()` is the
package version. The three distributions are `@tibfon/pq-lite-node`,
`pq-lite-python` (import `pq_lite`) and `io.github.thibautfontaine:pq-lite-java`,
all at `0.1.0`. Format changes require a major bump and a new `vectors/`
directory (`v1`, `v2`, ...).
