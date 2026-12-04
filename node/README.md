# @tibfon/pq-lite-node

**Lightweight post-quantum cryptography for Node.js.**

ML-KEM (FIPS 203, post-quantum key encapsulation) and ML-DSA (FIPS 204,
post-quantum signatures) in about 200 lines over `node:crypto`. No dependencies,
no native code.

Requires **Node 24.7+** (bundled OpenSSL 3.5).

```bash
npm install @tibfon/pq-lite-node
```

```js
const pq = require('@tibfon/pq-lite-node');

const kp = pq.kem.keygen();                              // ML-KEM-768
const { sharedSecret, ciphertext } = pq.kem.encapsulate(kp.publicKey);
pq.kem.decapsulate(kp.privateKey, ciphertext);           // === sharedSecret

const signer = pq.sig.keygen();                          // ML-DSA-65
const sig = pq.sig.sign(signer.privateKey, Buffer.from('hello'));
pq.sig.verify(signer.publicKey, Buffer.from('hello'), sig); // true
```

Algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`.

Keys are DER (`spki` / `pkcs8`); ciphertexts, signatures and shared secrets are
raw FIPS bytes. See the [spec](https://github.com/Thibaut-Fontaine/pq-lite/blob/main/SPEC.md) and the [Node guide](https://github.com/Thibaut-Fontaine/pq-lite/blob/main/docs/node.md).

MIT
