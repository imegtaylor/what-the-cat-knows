#!/bin/bash
# grow the page's cat: skin, coat (a thick one for the shade, a light one to draw), shade, pack.   bash bake/cat/run.sh 130000 70000
set -e; cd "$(dirname "$0")"; G=./furtool; NB=${1:-130000}; NH=${2:-70000}; O="-O3 -march=native -ffast-math -fopenmp -w"
../../node_modules/.bin/esbuild cat.mjs --bundle --platform=node --format=cjs --outfile=cat.cjs --log-level=warning
gcc $O fur/fur.c -o furtool -lm; gcc $O catocc.c -o catocc -lm
node cat.cjs skin
$G groom body.fmesh bodyd.hair ${DB:-1500000} .0040 .0135 2.0 4; $G groom head.fmesh headd.hair ${DH:-1100000} .0019 .0062 1 3
$G groom body.fmesh bodyw.hair $NB .0040 .0135 2.0 4; $G groom head.fmesh headw.hair $NH .0019 .0062 1 3 whisk.extra
./catocc occ.u8 bodyd.hair headd.hair -- bodyw.hair headw.hair
node cat.cjs pack
