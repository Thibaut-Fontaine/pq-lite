package io.github.thibautfontaine.pqlite;

import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.security.SignatureException;
import java.security.spec.NamedParameterSpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import javax.crypto.KEM;

/**
 * pq-lite — thin FIPS 203/204 façade over the JDK providers (JEP 496, JEP 497).
 *
 * <p>Formats (see SPEC.md):
 * <ul>
 *   <li>public key — X.509 SubjectPublicKeyInfo, DER</li>
 *   <li>private key — PKCS#8 PrivateKeyInfo, DER</li>
 *   <li>ciphertext / signature / shared secret — raw FIPS bytes</li>
 * </ul>
 *
 * <p>Requires JDK 24 or later. No third-party provider is required; no
 * Bouncy Castle classes are referenced.
 */
public final class PqLite {

  public static final String VERSION = "0.1.0";

  public static final String DEFAULT_KEM = "ML-KEM-768";
  public static final String DEFAULT_SIG = "ML-DSA-65";

  /** Portable set only (ML-KEM-512 is not exposed by pyca/cryptography). */
  public static final List<String> KEM_ALGS = List.of("ML-KEM-768", "ML-KEM-1024");

  public static final List<String> SIG_ALGS =
      List.of("ML-DSA-44", "ML-DSA-65", "ML-DSA-87");

  private static final int MAX_CONTEXT = 255;

  private PqLite() {}

  /** A key pair in its wire encoding. */
  public record KeyPairBytes(byte[] publicKey, byte[] privateKey) {}

  /** A KEM result: the shared secret and the ciphertext that carries it. */
  public record Encapsulated(byte[] sharedSecret, byte[] ciphertext) {}

  /** Static description of the library, matching the other implementations. */
  public static Map<String, Object> info() {
    return Map.of(
        "name", "pq-lite",
        "version", VERSION,
        "kem", KEM_ALGS,
        "sig", SIG_ALGS,
        "defaultKem", DEFAULT_KEM,
        "defaultSig", DEFAULT_SIG);
  }

  // ---------------------------------------------------------------- KEM

  public static KeyPairBytes kemKeygen() {
    return kemKeygen(DEFAULT_KEM);
  }

  public static KeyPairBytes kemKeygen(String alg) {
    String name = normalize(alg, KEM_ALGS, DEFAULT_KEM);
    try {
      KeyPairGenerator g = KeyPairGenerator.getInstance("ML-KEM");
      g.initialize(new NamedParameterSpec(name));
      KeyPair kp = g.generateKeyPair();
      return new KeyPairBytes(kp.getPublic().getEncoded(), kp.getPrivate().getEncoded());
    } catch (Exception e) {
      throw new IllegalStateException("ML-KEM keygen failed", e);
    }
  }

  public static Encapsulated kemEncapsulate(byte[] publicKey) {
    Objects.requireNonNull(publicKey, "publicKey");
    try {
      PublicKey pub =
          KeyFactory.getInstance("ML-KEM").generatePublic(new X509EncodedKeySpec(publicKey));
      KEM.Encapsulated e = KEM.getInstance("ML-KEM").newEncapsulator(pub).encapsulate();
      return new Encapsulated(e.key().getEncoded(), e.encapsulation());
    } catch (Exception e) {
      throw new IllegalStateException("ML-KEM encapsulation failed", e);
    }
  }

  /**
   * Decapsulates. Never reports rejection: an invalid ciphertext yields a
   * pseudorandom 32-byte secret, as required by FIPS 203.
   */
  public static byte[] kemDecapsulate(byte[] privateKey, byte[] ciphertext) {
    Objects.requireNonNull(privateKey, "privateKey");
    Objects.requireNonNull(ciphertext, "ciphertext");
    try {
      PrivateKey priv =
          KeyFactory.getInstance("ML-KEM").generatePrivate(new PKCS8EncodedKeySpec(privateKey));
      KEM.Decapsulator d = KEM.getInstance("ML-KEM").newDecapsulator(priv);
      return d.decapsulate(ciphertext).getEncoded();
    } catch (Exception e) {
      throw new IllegalStateException("ML-KEM decapsulation failed", e);
    }
  }

  // ------------------------------------------------------------ Signature

  public static KeyPairBytes sigKeygen() {
    return sigKeygen(DEFAULT_SIG);
  }

  public static KeyPairBytes sigKeygen(String alg) {
    String name = normalize(alg, SIG_ALGS, DEFAULT_SIG);
    try {
      KeyPairGenerator g = KeyPairGenerator.getInstance("ML-DSA");
      g.initialize(new NamedParameterSpec(name));
      KeyPair kp = g.generateKeyPair();
      return new KeyPairBytes(kp.getPublic().getEncoded(), kp.getPrivate().getEncoded());
    } catch (Exception e) {
      throw new IllegalStateException("ML-DSA keygen failed", e);
    }
  }

  public static byte[] sigSign(byte[] privateKey, byte[] message) {
    return sigSign(privateKey, message, null);
  }

  /**
   * Signs. A non-empty context is rejected because the JDK provider does not
   * implement FIPS 204 context strings (JEP 497, explicit non-goal).
   */
  public static byte[] sigSign(byte[] privateKey, byte[] message, byte[] context) {
    Objects.requireNonNull(privateKey, "privateKey");
    Objects.requireNonNull(message, "message");
    checkContext(context);
    try {
      PrivateKey priv =
          KeyFactory.getInstance("ML-DSA").generatePrivate(new PKCS8EncodedKeySpec(privateKey));
      Signature s = Signature.getInstance("ML-DSA");
      s.initSign(priv);
      s.update(message);
      return s.sign();
    } catch (Exception e) {
      throw new IllegalStateException("ML-DSA signing failed", e);
    }
  }

  public static boolean sigVerify(byte[] publicKey, byte[] message, byte[] signature) {
    return sigVerify(publicKey, message, signature, null);
  }

  /** Verifies. Returns false for any invalid signature. */
  public static boolean sigVerify(
      byte[] publicKey, byte[] message, byte[] signature, byte[] context) {
    Objects.requireNonNull(publicKey, "publicKey");
    Objects.requireNonNull(message, "message");
    Objects.requireNonNull(signature, "signature");
    checkContext(context);
    try {
      PublicKey pub =
          KeyFactory.getInstance("ML-DSA").generatePublic(new X509EncodedKeySpec(publicKey));
      Signature s = Signature.getInstance("ML-DSA");
      s.initVerify(pub);
      s.update(message);
      return s.verify(signature);
    } catch (SignatureException e) {
      return false;
    } catch (Exception e) {
      throw new IllegalStateException("ML-DSA verification failed", e);
    }
  }

  // --------------------------------------------------------------- utils

  private static void checkContext(byte[] context) {
    if (context == null || context.length == 0) return;
    if (context.length > MAX_CONTEXT) {
      throw new IllegalArgumentException("context must be at most " + MAX_CONTEXT + " bytes");
    }
    throw new UnsupportedOperationException(
        "FIPS 204 context strings are not supported by the JDK ML-DSA provider (JEP 497 "
            + "non-goal). Use an empty context, or Bouncy Castle's ContextParameterSpec.");
  }

  private static String normalize(String alg, List<String> allowed, String fallback) {
    if (alg == null) return fallback;
    String key = alg.trim().toUpperCase(java.util.Locale.ROOT);
    if (!allowed.contains(key)) {
      throw new IllegalArgumentException(
          "unsupported algorithm \"" + alg + "\"; expected one of " + String.join(", ", allowed));
    }
    return key;
  }
}
