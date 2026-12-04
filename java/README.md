# pq-lite-java

**Lightweight post-quantum cryptography for Java.**

Maven coordinates: `io.github.thibautfontaine:pq-lite-java`.

ML-KEM (FIPS 203, post-quantum key encapsulation) and ML-DSA (FIPS 204,
post-quantum signatures) in about 200 lines over the JDK providers. No
dependency, no Bouncy Castle.

Requires **JDK 24+** (JEP 496 / JEP 497).

```java
import io.github.thibautfontaine.pqlite.PqLite;

var kp = PqLite.kemKeygen();                       // ML-KEM-768
var e = PqLite.kemEncapsulate(kp.publicKey());
PqLite.kemDecapsulate(kp.privateKey(), e.ciphertext());

var signer = PqLite.sigKeygen();                   // ML-DSA-65
byte[] sig = PqLite.sigSign(signer.privateKey(), "hello".getBytes());
PqLite.sigVerify(signer.publicKey(), "hello".getBytes(), sig); // true
```

Not yet on Maven Central. Build from source:

```bash
cd java && ./build.sh     # compile + run the test suite
cd java && mvn package    # or produce target/pq-lite-java-0.1.0.jar
```

Algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`.

Keys are DER (`spki` / `pkcs8`); ciphertexts, signatures and shared secrets are
raw FIPS bytes. See the [spec](https://github.com/Thibaut-Fontaine/pq-lite/blob/main/SPEC.md) and the [Java guide](https://github.com/Thibaut-Fontaine/pq-lite/blob/main/docs/java.md).

**Context strings** are not supported by the JDK provider (JEP 497 non-goal);
passing a non-empty context throws `UnsupportedOperationException`.

MIT
