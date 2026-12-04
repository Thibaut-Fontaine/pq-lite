# pq-lite for Node.js

Post-quantum cryptography: ML-KEM (FIPS 203) for key encapsulation and ML-DSA (FIPS 204) for signatures, over `node:crypto`.

## Requirements

Node.js 24.7+ (bundled OpenSSL 3.5). No runtime dependencies.

## Install

```bash
npm install @tibfon/pq-lite-node
```

## Quick start

```js
const pq = require('@tibfon/pq-lite-node');

const kp = pq.kem.keygen();                        // ML-KEM-768
const { sharedSecret, ciphertext } = pq.kem.encapsulate(kp.publicKey);
const secret = pq.kem.decapsulate(kp.privateKey, ciphertext);
// secret.equals(sharedSecret) === true

const signer = pq.sig.keygen();                    // ML-DSA-65
const msg = Buffer.from('hello');
const sig = pq.sig.sign(signer.privateKey, msg);
pq.sig.verify(signer.publicKey, msg, sig);         // true
```

## API

```js
pq.info()                                              // { name, version, kem, sig, defaultKem, defaultSig }

pq.kem.keygen(alg = 'ML-KEM-768')                      // { publicKey, privateKey }
pq.kem.encapsulate(publicKey)                          // { sharedSecret, ciphertext }
pq.kem.decapsulate(privateKey, ciphertext)             // sharedSecret

pq.sig.keygen(alg = 'ML-DSA-65')                       // { publicKey, privateKey }
pq.sig.sign(privateKey, message, context?)             // signature
pq.sig.verify(publicKey, message, signature, context?) // boolean
```

Algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`.

## Wire formats

| Value | Encoding |
|---|---|
| public key | SPKI DER |
| private key | PKCS#8 DER |
| ciphertext / signature / shared secret | raw FIPS bytes |

## Behaviour

- `decapsulate` never fails: implicit rejection returns a pseudorandom secret.
- `verify` returns `false` on a bad signature; it never throws.
- Signing is hedged (randomized), as FIPS 204 specifies.
- Formats are portable across Node, Python and Java.

## Notes

Node emits the expanded PKCS#8 private-key form, which the Python library cannot read; generate such keys in Python or Java.

## Tests

```bash
cd node && node --test
```
