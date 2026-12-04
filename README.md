![Competition](https://make.fun/badge/news-image-20261204.svg)
![Rank](https://make.fun/badge/news-image-20261204/rushifapratama/world-news-04-dec-2026/rank.svg)
![Reward](https://make.fun/badge/news-image-20261204/rushifapratama/world-news-04-dec-2026/reward.svg)

# The World in One Image — 4 December 2026

A newspaper front page summing up the world's news of Friday, 4 December 2026:
an oil tanker hits a sea mine in the Strait of Hormuz and catches fire, a Russian
strike on a Kyiv shopping centre, Nepal's flood toll, the US Senate passing the
Epstein files bill, Nvidia's chief testifying on China chips, Bitcoin's 14% slide,
and more — with a markets strip and an "Also today" round-up.

`main.ts` (Node 22, standard library only) copies the pre-rendered `entry.png`
(1024×1024, under 1 MiB) to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output`).
`node main.ts --check` validates the PNG (magic bytes, chunk CRCs, IEND, size and
dimensions); `node main.ts --summary` prints its size, dimensions, sha256 and gate
result. Both runs write byte-identical output.
