'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pq = require('..');

test('info reports the portable set', () => {
  const i = pq.info();
  assert.equal(i.name, 'pq-lite');
  assert.deepEqual(i.kem, ['ML-KEM-768', 'ML-KEM-1024']);
  assert.deepEqual(i.sig, ['ML-DSA-44', 'ML-DSA-65', 'ML-DSA-87']);
  assert.equal(i.defaultKem, 'ML-KEM-768');
  assert.equal(i.defaultSig, 'ML-DSA-65');
});

for (const alg of ['ML-KEM-768', 'ML-KEM-1024']) {
  test(`${alg}: keygen -> encapsulate -> decapsulate`, () => {
    const kp = pq.kem.keygen(alg);
    const { sharedSecret, ciphertext } = pq.kem.encapsulate(kp.publicKey);
    assert.equal(sharedSecret.length, 32);
    const recovered = pq.kem.decapsulate(kp.privateKey, ciphertext);
    assert.deepEqual(recovered, sharedSecret);
  });
}

test('decapsulate rejects a wrong-length ciphertext but not an invalid one', () => {
  const kp = pq.kem.keygen();
  const { ciphertext } = pq.kem.encapsulate(kp.publicKey);
  const flipped = Buffer.from(ciphertext);
  flipped[0] ^= 0xff;
  const bogus = pq.kem.decapsulate(kp.privateKey, flipped);
  assert.equal(bogus.length, 32); // implicit rejection, no throw
  assert.throws(() => pq.kem.decapsulate(kp.privateKey, ciphertext.subarray(1)));
});

for (const alg of ['ML-DSA-44', 'ML-DSA-65', 'ML-DSA-87']) {
  test(`${alg}: sign -> verify`, () => {
    const kp = pq.sig.keygen(alg);
    const msg = Buffer.from('hello pq-lite');
    const s = pq.sig.sign(kp.privateKey, msg);
    assert.equal(pq.sig.verify(kp.publicKey, msg, s), true);
    assert.equal(pq.sig.verify(kp.publicKey, Buffer.from('tampered'), s), false);
  });
}

test('signatures are hedged, not deterministic', () => {
  const kp = pq.sig.keygen();
  const msg = Buffer.from('same input');
  const a = pq.sig.sign(kp.privateKey, msg);
  const b = pq.sig.sign(kp.privateKey, msg);
  assert.notDeepEqual(a, b);
  assert.equal(pq.sig.verify(kp.publicKey, msg, a), true);
  assert.equal(pq.sig.verify(kp.publicKey, msg, b), true);
});

test('context strings bind signatures', () => {
  const kp = pq.sig.keygen();
  const msg = Buffer.from('msg');
  const ctx = Buffer.from('pq-lite/v1');
  const s = pq.sig.sign(kp.privateKey, msg, ctx);
  assert.equal(pq.sig.verify(kp.publicKey, msg, s, ctx), true);
  assert.equal(pq.sig.verify(kp.publicKey, msg, s), false);
  assert.equal(pq.sig.verify(kp.publicKey, msg, s, Buffer.from('other')), false);
  assert.throws(() => pq.sig.sign(kp.privateKey, msg, Buffer.alloc(256)), RangeError);
});

test('public keys are SubjectPublicKeyInfo DER', () => {
  const kp = pq.kem.keygen();
  assert.equal(kp.publicKey[0], 0x30); // SEQUENCE
  assert.equal(kp.privateKey[0], 0x30);
});

test('cross-language vectors verify', () => {
  const dir = path.join(__dirname, '..', '..', 'vectors', 'v1');
  if (!fs.existsSync(path.join(dir, 'kem-private.pkcs8'))) return;
  const r = (n) => fs.readFileSync(path.join(dir, n));

  assert.deepEqual(
    pq.kem.decapsulate(r('kem-private.pkcs8'), r('kem-ciphertext.bin')),
    r('kem-shared-secret.bin')
  );
  assert.equal(pq.sig.verify(r('sig-public.spki'), r('sig-message.bin'), r('sig-signature.bin')), true);
  assert.equal(
    pq.sig.verify(
      r('sig-ctx-public.spki'),
      r('sig-ctx-message.bin'),
      r('sig-ctx-signature.bin'),
      r('sig-ctx-context.bin')
    ),
    true
  );
});

test('unknown algorithms are rejected', () => {
  assert.throws(() => pq.kem.keygen('ML-KEM-512'), RangeError);
  assert.throws(() => pq.sig.keygen('DILITHIUM3'), RangeError);
});
