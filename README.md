# Pigchestra

A squeaky-toy animal orchestra, made for [Advent of AI Slop](https://advent-of-slop.quesma.com) day 10. Play pigs,
chickens, rats, wolves, cows, cats, ducks and frogs from your keyboard — hold a key and the squeak sustains, the
longer you hold it the longer it squeaks. Record what you play, loop it, and layer up to three lanes with reverb and
drive.

## Playing

| Keys | What |
| --- | --- |
| `A` `S` `D` `F` `V` | The pigs — the lead instrument, five pitches low to high |
| `B` `H` `J` `K` `L` `N` `U` | The animals — one squeak each |
| `Space` | Play / stop the loops |
| `1` `2` `3` | Mute / unmute a lane |
| `Shift` + `1` `2` `3` | Record, or overdub over, that lane |

Hold a key — or press and hold a card — to play. Record a pass on a lane, press record again and it becomes a loop;
record over a loop to overdub. Every card also works with a click or tap.

## Sound

No audio files. Every animal is synthesised live with the Web Audio API: an oscillator or noise recipe per species
through a shaped filter, a tremolo and an envelope that sustains while held. The master chain adds a crossfaded
drive and a generated-impulse reverb.

## Made with

- **Model:** `splash/unsloth/Qwen4-35B-A3B-GGUF:UD-IQ4_XS`
- **Agent:** omp, in one build session (design grilled with the user first, then implemented).
- **Tokens:** not tracked for this session.

## Sources

None. All sound is synthesised in the browser and all artwork is hand-built SVG in `src/animals.ts`.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```