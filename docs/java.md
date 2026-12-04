# pq-lite for Java

Post-quantum cryptography: ML-KEM (FIPS 203) for key encapsulation and ML-DSA (FIPS 204) for signatures, over the JDK providers.

## Requirements

JDK 24+ (JEP 496 / JEP 497). No runtime dependencies, no Bouncy Castle.

## Install

Not on Maven Central yet. Use the release jars or build from source (`cd java && mvn package`).
Coordinates: `io.github.thibautfontaine:pq-lite-java:0.1.0`.

## Quick start

```java
import io.github.thibautfontaine.pqlite.PqLite;

var kp = PqLite.kemKeygen();                       // ML-KEM-768
var e = PqLite.kemEncapsulate(kp.publicKey());
byte[] secret = PqLite.kemDecapsulate(kp.privateKey(), e.ciphertext());

var signer = PqLite.sigKeygen();                   // ML-DSA-65
byte[] sig = PqLite.sigSign(signer.privateKey(), "hello".getBytes());
PqLite.sigVerify(signer.publicKey(), "hello".getBytes(), sig); // true
```

## API

```java
PqLite.info()                                     // Map<String, Object>

PqLite.kemKeygen()                                // KeyPairBytes
PqLite.kemKeygen(String alg)
PqLite.kemEncapsulate(byte[] publicKey)           // Encapsulated
PqLite.kemDecapsulate(byte[] privateKey, byte[] ciphertext)  // byte[]

PqLite.sigKeygen()                                // KeyPairBytes
PqLite.sigKeygen(String alg)
PqLite.sigSign(byte[] privateKey, byte[] message)  // byte[]
PqLite.sigSign(byte[] privateKey, byte[] message, byte[] context)
PqLite.sigVerify(byte[] publicKey, byte[] message, byte[] signature)  // boolean
PqLite.sigVerify(byte[] publicKey, byte[] message, byte[] signature, byte[] context)
```

Algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`.

## Wire formats

| Value | Encoding |
|---|---|
| public key | SPKI DER |
| private key | PKCS#8 DER |
| ciphertext / signature / shared secret | raw FIPS bytes |

## Behaviour

- `kemDecapsulate` never fails: implicit rejection returns a pseudorandom secret.
- `sigVerify` returns `false` on a bad signature; it never throws.
- Signing is hedged (randomized), as FIPS 204 specifies.
- Formats are portable across Node, Python and Java.

## Notes

FIPS 204 context strings are not supported: a non-empty context throws `UnsupportedOperationException`.

## Tests

```bash
cd java && ./build.sh test
```
