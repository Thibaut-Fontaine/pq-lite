# pq-lite (Node)

FIPS 203 (ML-KEM) and FIPS 204 (ML-DSA) in ~200 lines over `node:crypto`.
No dependencies, no native code.

Requires **Node 24.7+** (bundled OpenSSL 3.5).

```js
const pq = require('pq-lite');

const kp = pq.kem.keygen();                              // ML-KEM-768
const { sharedSecret, ciphertext } = pq.kem.encapsulate(kp.publicKey);
pq.kem.decapsulate(kp.privateKey, ciphertext);           // === sharedSecret

const signer = pq.sig.keygen();                          // ML-DSA-65
const sig = pq.sig.sign(signer.privateKey, Buffer.from('hello'));
pq.sig.verify(signer.publicKey, Buffer.from('hello'), sig); // true
```

Algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`.

Keys are DER (`spki` / `pkcs8`); ciphertexts, signatures and shared secrets are
raw FIPS bytes. See the [spec](../SPEC.md).

MIT
