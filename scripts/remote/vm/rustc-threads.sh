#!/bin/bash
# cargo's RUSTC_WORKSPACE_WRAPPER on the build machine: `rustc-threads.sh <rustc> <its arguments>`. The workspace's own
# crates are compiled with rustc's parallel front end, eight threads each: the last crates of a build wait for each other
# and leave the machine idle (docs/native/remote-build.md, "Eight threads a crate"). The dependencies are built as before,
# so that the lanes and the seeds keep them.
# bash and not sh, which is dash there: dash drops the variables whose name it could not set, and cargo gives the tests
# theirs as CARGO_BIN_EXE_hangar-box.
# The option is unstable, hence RUSTC_BOOTSTRAP; no unstable language feature is let in with it (-Zallow-features=).
rustc=$1
shift
RUSTC_BOOTSTRAP=1 exec "$rustc" "$@" -Zthreads=8 -Zallow-features=
