#!/bin/bash
# bash bake/run.sh cat | house | village | wood | city | under      then: npm run build
# The house takes about 25 minutes on two cores, the others a few minutes each.
set -e; cd "$(dirname "$0")/.."; mkdir -p bake/out
[ -x bake/bake2 ] || gcc -O3 -march=native -ffast-math -fopenmp -w bake/bake.c -o bake/bake2 -lm
js() { node_modules/.bin/esbuild bake/$1.mjs --bundle --platform=node --format=cjs --outfile=bake/out/$1.cjs --log-level=warning; }
place() { js place; node bake/out/place.cjs $1 $2 ${3:-48}; }
case "$1" in
  cat) bash bake/cat/run.sh 130000 70000 ;;
  house) js house; node bake/out/house.cjs ${2:-28}; node bake/out/house.cjs ${2:-28} pipe; python3 bake/pack.py house ;;
  village) place village village; js rim; node bake/out/rim.cjs village village; python3 bake/pack.py village ;;
  wood) place wood northwood; js rim; node bake/out/rim.cjs wood northwood; python3 bake/pack.py wood ;;
  city) place city presents; python3 bake/pack.py city ;;
  under) place under underneath; python3 bake/pack.py under ;;
  *) sed -n 2,3p "$0" ;;
esac
