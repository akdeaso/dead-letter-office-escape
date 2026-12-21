# Dead Letter Office — every clue you read burns a letter you cannot deliver (144 routes, 36 stamps, 12 letters, 3 locks)

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/akdeaso/dead-letter-office-escape/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/akdeaso/dead-letter-office-escape/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

An original escape room game for the browser, made for the make.fun bounty
[Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600).

You are locked in the night post office with Postmistress Vale, who intends
to burn the unsorted sack at the dawn bell. **Every clue you read by
lamplight burns one of the 12 letters you are meant to deliver** — and so
does a wrong keypad code, and so does every fifteenth move when the bell
rings. Escape with letters still deliverable, or watch the sack burn.

One room, one frame: a sorting wall of **144 routes** (12 × 12 pigeonholes,
each a generated town with its own stamp), a parcel cage with a keypad
(lock 1), a stamp drawer holding **36 stamps** (6 colours × 6 values) behind
three symbol dials (lock 2), and the street door with two keyholes (lock 3).
Three letters glow gold in plain sight; their postmarks open the cage, the
stamp strip names the dial symbols, and both keys open the door. The
inventory, the letters left to deliver, Vale's intent and the clue card are
always on screen.

![The office: sorting wall, cage, drawer, door, inventory](screenshots/1-room.jpg)
![Parcel cage keypad](screenshots/2-cage.jpg)
![Stamp drawer dials](screenshots/3-drawer.jpg)
![Escaped at dawn](screenshots/4-escape.jpg)

## Play

Serve `game/` with any static server, or from this repository:

```sh
node serve.ts   # http://localhost:8080
```

Mouse: click glowing letters, the cage, the drawer, the door.
Keyboard: digits on the keypad, 1–3 turn dials, H burns a letter for a
hint, Esc closes a panel, R restarts. Add `?seed=N` for a different office;
`?shot=room|cage|drawer|escape` stages the screenshot states.

## Build

`main.ts` (Node 22) hands in `game/`, `screenshots/` and `dossier.json`
using the vendored make.fun library, unchanged from the kit:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; all art is drawn in code, all sound is synthesized.
