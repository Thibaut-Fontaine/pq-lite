# pq-lite-python

**Lightweight post-quantum cryptography for Python.**

Distribution name `pq-lite-python`, import name `pq_lite`.

ML-KEM (FIPS 203, post-quantum key encapsulation) and ML-DSA (FIPS 204,
post-quantum signatures) in about 200 lines over
[`cryptography`](https://cryptography.io). No native build.

Requires **Python 3.9+** and **`cryptography >= 48`**.

```bash
pip install pq-lite-python
```

```python
import pq_lite

kp = pq_lite.kem.keygen()                       # ML-KEM-768
out = pq_lite.kem.encapsulate(kp["publicKey"])
pq_lite.kem.decapsulate(kp["privateKey"], out["ciphertext"])

signer = pq_lite.sig.keygen()                   # ML-DSA-65
sig = pq_lite.sig.sign(signer["privateKey"], b"hello")
pq_lite.sig.verify(signer["publicKey"], b"hello", sig)  # True
```

Algorithms: `ML-KEM-768`, `ML-KEM-1024`, `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`.

Keys are DER (`spki` / `pkcs8`); ciphertexts, signatures and shared secrets are
raw FIPS bytes. See the [spec](https://github.com/Thibaut-Fontaine/pq-lite/blob/main/SPEC.md) and the [Python guide](https://github.com/Thibaut-Fontaine/pq-lite/blob/main/docs/python.md).

MIT
