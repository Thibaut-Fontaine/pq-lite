#!/usr/bin/env bash
# Compile and test pq-lite for Java.
# Requires JDK 24+. Set JAVA25_HOME to point at a specific JDK.
set -euo pipefail
cd "$(dirname "$0")"

JH="${JAVA25_HOME:-$HOME/.local/jdk25}"
if [ -x "$JH/bin/javac" ]; then
  JAVAC="$JH/bin/javac"; JAVA="$JH/bin/java"
else
  JAVAC=javac; JAVA=java
fi

case "${1:-test}" in
  test)
    rm -rf target/classes target/test-classes
    mkdir -p target/classes target/test-classes
    find src/main/java -name '*.java' > target/main-sources.txt
    find src/test/java -name '*.java' > target/test-sources.txt
    "$JAVAC" --release 24 -d target/classes @target/main-sources.txt
    "$JAVAC" --release 24 -cp target/classes -d target/test-classes @target/test-sources.txt
    "$JAVA" -cp target/classes:target/test-classes \
      io.github.thibautfontaine.pqlite.PqLiteTest ../vectors/v1
    ;;
  clean)
    rm -rf target
    ;;
  *)
    echo "usage: $0 [test|clean]" >&2
    exit 1
    ;;
esac
