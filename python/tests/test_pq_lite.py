import pathlib
import unittest

import pq_lite

VECTORS = pathlib.Path(__file__).resolve().parents[2] / "vectors" / "v1"


class InfoTest(unittest.TestCase):
    def test_info(self):
        i = pq_lite.info()
        self.assertEqual(i["name"], "pq-lite")
        self.assertEqual(i["kem"], ["ML-KEM-768", "ML-KEM-1024"])
        self.assertEqual(i["sig"], ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"])
        self.assertEqual(i["defaultKem"], "ML-KEM-768")
        self.assertEqual(i["defaultSig"], "ML-DSA-65")


class KemTest(unittest.TestCase):
    def test_roundtrip(self):
        for alg in pq_lite.KEM_ALGS:
            kp = pq_lite.kem.keygen(alg)
            out = pq_lite.kem.encapsulate(kp["publicKey"])
            self.assertEqual(len(out["sharedSecret"]), 32)
            self.assertEqual(
                pq_lite.kem.decapsulate(kp["privateKey"], out["ciphertext"]),
                out["sharedSecret"],
            )

    def test_implicit_rejection(self):
        kp = pq_lite.kem.keygen()
        ct = pq_lite.kem.encapsulate(kp["publicKey"])["ciphertext"]
        bad = bytes([ct[0] ^ 0xFF]) + ct[1:]
        self.assertEqual(len(pq_lite.kem.decapsulate(kp["privateKey"], bad)), 32)
        with self.assertRaises(ValueError):
            pq_lite.kem.decapsulate(kp["privateKey"], ct[1:])

    def test_der_headers(self):
        kp = pq_lite.kem.keygen()
        self.assertEqual(kp["publicKey"][0], 0x30)
        self.assertEqual(kp["privateKey"][0], 0x30)


class SigTest(unittest.TestCase):
    def test_roundtrip(self):
        for alg in pq_lite.SIG_ALGS:
            kp = pq_lite.sig.keygen(alg)
            msg = b"hello pq-lite"
            s = pq_lite.sig.sign(kp["privateKey"], msg)
            self.assertTrue(pq_lite.sig.verify(kp["publicKey"], msg, s))
            self.assertFalse(pq_lite.sig.verify(kp["publicKey"], b"tampered", s))

    def test_hedged(self):
        kp = pq_lite.sig.keygen()
        a = pq_lite.sig.sign(kp["privateKey"], b"same")
        b = pq_lite.sig.sign(kp["privateKey"], b"same")
        self.assertNotEqual(a, b)
        self.assertTrue(pq_lite.sig.verify(kp["publicKey"], b"same", a))
        self.assertTrue(pq_lite.sig.verify(kp["publicKey"], b"same", b))

    def test_context(self):
        kp = pq_lite.sig.keygen()
        s = pq_lite.sig.sign(kp["privateKey"], b"msg", b"pq-lite/v1")
        self.assertTrue(pq_lite.sig.verify(kp["publicKey"], b"msg", s, b"pq-lite/v1"))
        self.assertFalse(pq_lite.sig.verify(kp["publicKey"], b"msg", s))
        self.assertFalse(pq_lite.sig.verify(kp["publicKey"], b"msg", s, b"other"))
        with self.assertRaises(ValueError):
            pq_lite.sig.sign(kp["privateKey"], b"msg", b"x" * 256)

    def test_unknown_algorithm(self):
        with self.assertRaises(ValueError):
            pq_lite.kem.keygen("ML-KEM-512")
        with self.assertRaises(ValueError):
            pq_lite.sig.keygen("DILITHIUM3")


@unittest.skipUnless((VECTORS / "kem-private.pkcs8").exists(), "vectors not generated")
class VectorTest(unittest.TestCase):
    def r(self, name):
        return (VECTORS / name).read_bytes()

    def test_kem_vector(self):
        self.assertEqual(
            pq_lite.kem.decapsulate(self.r("kem-private.pkcs8"), self.r("kem-ciphertext.bin")),
            self.r("kem-shared-secret.bin"),
        )

    def test_sig_vector(self):
        self.assertTrue(
            pq_lite.sig.verify(
                self.r("sig-public.spki"),
                self.r("sig-message.bin"),
                self.r("sig-signature.bin"),
            )
        )

    def test_sig_context_vector(self):
        self.assertTrue(
            pq_lite.sig.verify(
                self.r("sig-ctx-public.spki"),
                self.r("sig-ctx-message.bin"),
                self.r("sig-ctx-signature.bin"),
                self.r("sig-ctx-context.bin"),
            )
        )


if __name__ == "__main__":
    unittest.main()
