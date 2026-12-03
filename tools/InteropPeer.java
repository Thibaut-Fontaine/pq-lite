import java.nio.file.Files;
import java.nio.file.Path;
import io.github.thibautfontaine.pqlite.PqLite;

/** Interop peer for tools/interop.mjs. Not part of the published jar. */
public final class InteropPeer {
  public static void main(String[] args) throws Exception {
    String cmd = args[0];
    switch (cmd) {
      case "kem-keygen" -> {
        var kp = PqLite.kemKeygen();
        Files.write(Path.of(args[1]), kp.publicKey());
        Files.write(Path.of(args[2]), kp.privateKey());
      }
      case "sig-keygen" -> {
        var kp = PqLite.sigKeygen();
        Files.write(Path.of(args[1]), kp.publicKey());
        Files.write(Path.of(args[2]), kp.privateKey());
      }
      case "kem-encaps" -> {
        var e = PqLite.kemEncapsulate(Files.readAllBytes(Path.of(args[1])));
        Files.write(Path.of(args[2]), e.ciphertext());
        Files.write(Path.of(args[3]), e.sharedSecret());
      }
      case "kem-decaps" ->
          Files.write(
              Path.of(args[3]),
              PqLite.kemDecapsulate(
                  Files.readAllBytes(Path.of(args[1])), Files.readAllBytes(Path.of(args[2]))));
      case "sign" ->
          Files.write(
              Path.of(args[4]),
              PqLite.sigSign(
                  Files.readAllBytes(Path.of(args[1])),
                  Files.readAllBytes(Path.of(args[2])),
                  Files.readAllBytes(Path.of(args[3]))));
      case "verify" -> {
        boolean ok =
            PqLite.sigVerify(
                Files.readAllBytes(Path.of(args[1])),
                Files.readAllBytes(Path.of(args[2])),
                Files.readAllBytes(Path.of(args[3])),
                Files.readAllBytes(Path.of(args[4])));
        System.out.println(ok ? "true" : "false");
      }
      default -> throw new IllegalArgumentException("unknown command " + cmd);
    }
  }
}
