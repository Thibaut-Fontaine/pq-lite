package io.github.thibautfontaine.pqlite;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

/** Dependency-free test runner: {@code java ... PqLiteTest} (exit 0 = pass). */
public final class PqLiteTest {

  private static int passed;

  public static void main(String[] args) throws Exception {
    info();
    for (String alg : PqLite.KEM_ALGS) kemRoundtrip(alg);
    implicitRejection();
    for (String alg : PqLite.SIG_ALGS) sigRoundtrip(alg);
    hedged();
    contextRejected();
    unknownAlgorithms();
    if (args.length > 0) vectors(Path.of(args[0]));
    System.out.println("OK — " + passed + " checks passed");
  }

  static void info() {
    var i = PqLite.info();
    check("info.name", "pq-lite".equals(i.get("name")));
    check("info.kem", PqLite.KEM_ALGS.equals(i.get("kem")));
    check("info.sig", PqLite.SIG_ALGS.equals(i.get("sig")));
  }

  static void kemRoundtrip(String alg) {
    var kp = PqLite.kemKeygen(alg);
    var e = PqLite.kemEncapsulate(kp.publicKey());
    check(alg + " shared secret length", e.sharedSecret().length == 32);
    check(
        alg + " decapsulate",
        Arrays.equals(PqLite.kemDecapsulate(kp.privateKey(), e.ciphertext()), e.sharedSecret()));
    check(alg + " spki", kp.publicKey()[0] == 0x30);
    check(alg + " pkcs8", kp.privateKey()[0] == 0x30);
  }

  static void implicitRejection() {
    var kp = PqLite.kemKeygen();
    var ct = PqLite.kemEncapsulate(kp.publicKey()).ciphertext();
    byte[] bad = ct.clone();
    bad[0] ^= (byte) 0xFF;
    check("implicit rejection length", PqLite.kemDecapsulate(kp.privateKey(), bad).length == 32);
  }

  static void sigRoundtrip(String alg) {
    var kp = PqLite.sigKeygen(alg);
    byte[] msg = "hello pq-lite".getBytes();
    byte[] s = PqLite.sigSign(kp.privateKey(), msg);
    check(alg + " verify", PqLite.sigVerify(kp.publicKey(), msg, s));
    check(alg + " tampered", !PqLite.sigVerify(kp.publicKey(), "tampered".getBytes(), s));
  }

  static void hedged() {
    var kp = PqLite.sigKeygen();
    byte[] a = PqLite.sigSign(kp.privateKey(), "same".getBytes());
    byte[] b = PqLite.sigSign(kp.privateKey(), "same".getBytes());
    check("hedged", !Arrays.equals(a, b));
    check("hedged verify a", PqLite.sigVerify(kp.publicKey(), "same".getBytes(), a));
    check("hedged verify b", PqLite.sigVerify(kp.publicKey(), "same".getBytes(), b));
  }

  static void contextRejected() {
    var kp = PqLite.sigKeygen();
    try {
      PqLite.sigSign(kp.privateKey(), "m".getBytes(), "ctx".getBytes());
      check("context rejected", false);
    } catch (UnsupportedOperationException expected) {
      check("context rejected", true);
    }
  }

  static void unknownAlgorithms() {
    try {
      PqLite.kemKeygen("ML-KEM-512");
      check("unknown kem rejected", false);
    } catch (IllegalArgumentException expected) {
      check("unknown kem rejected", true);
    }
  }

  static void vectors(Path dir) throws Exception {
    if (!Files.isDirectory(dir)) return;
    byte[] kemPriv = Files.readAllBytes(dir.resolve("kem-private.pkcs8"));
    byte[] kemCt = Files.readAllBytes(dir.resolve("kem-ciphertext.bin"));
    byte[] kemSs = Files.readAllBytes(dir.resolve("kem-shared-secret.bin"));
    check(
        "vector kem",
        Arrays.equals(PqLite.kemDecapsulate(kemPriv, kemCt), kemSs));

    byte[] sigPub = Files.readAllBytes(dir.resolve("sig-public.spki"));
    byte[] msg = Files.readAllBytes(dir.resolve("sig-message.bin"));
    byte[] sig = Files.readAllBytes(dir.resolve("sig-signature.bin"));
    check("vector sig", PqLite.sigVerify(sigPub, msg, sig));
  }

  static void check(String name, boolean ok) {
    if (!ok) throw new AssertionError("FAILED: " + name);
    passed++;
  }
}
