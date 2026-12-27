#!/usr/bin/env bash
# The build machine's setup, run as root on a fresh Vast.ai instance (an ubuntu:22.04 container) by
# scripts/remote/hangar_rbuild.py, which streams this file over SSH. Idempotent.
#
# What the CI's rust job installs on its ubuntu-22.04 runner (.github/workflows/ci.yml): the same release, so
# the same glibc as the AppImage; the system libraries the workspace links (WebKitGTK for the webview helper's
# engine, ALSA for cpal, OpenSSL), a C compiler for the crates whose build scripts compile C, mold as the
# linker (`ld` points to it, like rui314/setup-mold), and one Rust, RUST_VERSION,
# with rustfmt, clippy and the wasm32 target the kit tests build for. Mesa's software Vulkan driver (lavapipe)
# lets the 3D capture tests draw, as on a GitHub runner, instead of skipping for want of an adapter, and the
# fonts a runner has let the views' tests shape text (cosmic-text panics with "no default font found" without).
set -euo pipefail
MOLD_VERSION=3.0.0
# Raised by hand, never by a release of Rust: a box newer than the others finds lints they do not (a check red for
# nothing the branch did, 24 Dec 2026) and builds everything again, the mirror of dependencies being another Rust's.
# To raise it: the new number here, the new lints mended, then a full check, which refreshes the mirror.
RUST_VERSION=1.100.1
export DEBIAN_FRONTEND=noninteractive
hb=/root/hb
mkdir -p "$hb/state" "$hb/lanes" "$hb/bin"
say() { echo "[rbuild-box] $*"; }
t0=$(date +%s)

APT=(apt-get -o DPkg::Lock::Timeout=300 -o Acquire::Retries=3)
PKGS=(build-essential pkg-config libwebkit2gtk-4.1-dev libasound2-dev libssl-dev
      libxkbcommon-dev libxkbcommon-x11-dev libxcb1-dev libfontconfig1-dev
      git rsync curl ca-certificates python3 xz-utils zstd procps openssh-client file
      mesa-vulkan-drivers libvulkan1 fontconfig fonts-dejavu-core fonts-liberation)
ok=0
for attempt in 1 2 3; do
  if "${APT[@]}" update -qq >"$hb/state/apt.log" 2>&1 &&
     "${APT[@]}" install -y -qq --no-install-recommends "${PKGS[@]}" >>"$hb/state/apt.log" 2>&1; then
    ok=1; break
  fi
  say "apt-get failed (attempt $attempt), retrying"; sleep $((attempt * 15))
done
[ "$ok" = 1 ] || { tail -25 "$hb/state/apt.log"; exit 1; }
say "system packages in $(( $(date +%s) - t0 )) s"

# To a file, never straight into a pipe: one that stalls (under 10 kB/s for 30 s) starts again whole, where it once
# held a rented machine for 28 minutes (26 Dec 2026).
fetch() { curl --proto '=https' --tlsv1.2 -fsSL --connect-timeout 20 --speed-limit 10000 --speed-time 30 \
               --retry 5 --retry-delay 2 --retry-all-errors -o "$2" "$1"; }
if ! /usr/local/bin/mold --version 2>/dev/null | grep -q "mold $MOLD_VERSION "; then
  fetch "https://github.com/rui314/mold/releases/download/v$MOLD_VERSION/mold-$MOLD_VERSION-x86_64-linux.tar.gz" /tmp/mold.tgz
  tar -xzf /tmp/mold.tgz -C /usr/local --strip-components=1
  rm -f /tmp/mold.tgz
fi
ld_real=$(realpath /usr/bin/ld)
[ "$ld_real" = /usr/local/bin/mold ] || ln -sf /usr/local/bin/mold "$ld_real"

export CARGO_HOME=/root/.cargo RUSTUP_HOME=/root/.rustup PATH=/root/.cargo/bin:$PATH
if [ ! -x /root/.cargo/bin/rustup ]; then
  fetch https://sh.rustup.rs /tmp/rustup-init.sh
  sh /tmp/rustup-init.sh -y -q --no-modify-path --profile minimal --default-toolchain "$RUST_VERSION" \
      --component rustfmt,clippy --target wasm32-unknown-unknown </dev/null >"$hb/state/rustup.log" 2>&1 ||
    { tail -25 "$hb/state/rustup.log"; exit 1; }
else
  rustup toolchain install "$RUST_VERSION" --no-self-update --profile minimal --component rustfmt,clippy \
    --target wasm32-unknown-unknown >"$hb/state/rustup.log" 2>&1 || { tail -25 "$hb/state/rustup.log"; exit 1; }
  rustup default "$RUST_VERSION" >>"$hb/state/rustup.log" 2>&1
fi

say "ready in $(( $(date +%s) - t0 )) s: $(nproc) threads, $(awk '/MemTotal/{printf "%d", $2/1048576}' /proc/meminfo) GB," \
    "$(df -BG --output=avail /root | tail -1 | tr -d ' ') free, glibc $(ldd --version | head -1 | awk '{print $NF}')," \
    "$(rustc -V), $(ld --version | head -1)"
