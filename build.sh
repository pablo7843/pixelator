#!/bin/sh
# Blood engine -> web/motor.wasm. Needs Blood 0.0.26 and LLVM (clang, wasm-ld) on the PATH.
cd "$(dirname "$0")/motor" && blood build motor --target wasm32-unknown-unknown --emit cdylib --opt 3 -o ../web/motor.wasm
