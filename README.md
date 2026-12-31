# Pixelator

**A darkroom that develops your photos into pixel art.** Upload a photo, use your camera or step into the photo booth. Nothing leaves your device.

**[Try it in your browser](https://pablo7843.github.io/pixelator/)** · [Español](README.es.md)

![Five marbles, half photo and half pixel art with ink outlines, in a pixel art darkroom](docs/app.png)

The engine is written in [Blood](https://github.com/anomalyco/blood), a very young language, and compiled to WebAssembly. There is no server, no framework and no dependencies.

## What it does

- **Thirteen films.** Colours picked from your photo, old machines (Game Boy, NES, C64, ZX Spectrum, CGA, PICO-8), darkroom classics, and the real colours of Hama beads.
- **Five kinds of dithering**, from flat colour to fine dust.
- **Framing** for avatars, phone wallpapers and screens: drag, wheel or pinch.
- **A hand-drawn look**: it removes stray pixels and draws outlines, soft or in ink.
- **Live camera**, already in pixels.
- **PNG download**, up to 16 times the size with sharp pixels.

![The same sunset on eight films](docs/films.png)

## The photo booth

![A strip of four photos with the date, freshly developed](docs/booth.png)

A countdown, four photos and a strip with the date slides out of the tray. The four are developed together so they share their colours, and you can still change the film, the light or the layout afterwards.

## From the screen to the table

![A Hama bead pattern: the shopping list and one numbered board](docs/pattern.png)

It prints patterns for Hama beads and cross stitch: a cover with how many pieces of each colour you need, then the numbered grid. Bead boards come out at real size, one per page, with the code of each bag. Screen colours are approximate.

## How the engine works

Each photo goes through `motor/main.blood` in this order:

1. **Shrink**: averages each block of the photo in linear light, so bright details do not go dark.
2. **Adjust** brightness, contrast and colour.
3. **Pick the colours** with k-means in Oklab, a colour space where distances match what the eye sees.
4. **Find the edges**, before the dithering fills the picture with dots.
5. **Paint** every pixel with the closest colour of the film, with ordered or error diffusion dithering.
6. **Clean and ink**: stray pixels out, outlines in, always with colours of the film.

On my computer, in Node, a 12-megapixel photo takes about 34 ms the first time and 4 ms for each change after that.

## Run it

Any static server works:

```sh
python -m http.server 4173 --directory web
```

The compiled engine is in the repository. To rebuild it you need Blood 0.0.26 and LLVM (`clang` and `wasm-ld`):

```sh
sh build.sh
```

Blood is pre-alpha and changes quickly: another version may not compile this code.

## Tests

```sh
node --test test/*.test.mjs    # the compiled engine, the patterns and the photo booth
cd motor && blood test         # the engine from inside
```

## How it is built

| | |
| --- | --- |
| `motor/` | The engine, in Blood |
| `web/motor.js` | The bridge between the page and the engine |
| `web/app.js` | Photos, camera, photo booth and controls |
| `web/scene.js`, `web/kit.js` | The darkroom, drawn on a canvas |
| `web/samples.js` | The sample photos, computed instead of downloaded |
| `web/booth.js`, `web/template.js` | The photo booth sheet and the printable patterns |

## Credits

MIT licence. Bead colours come from [maxcleme/beadcolors](https://github.com/maxcleme/beadcolors) ([MIT](web/HAMA-LICENSE.txt)). Fonts: [VT323](web/fonts/vt323-LICENSE.txt) and [PC Sec Head](web/fonts/pcsec-head-OFL.txt). Hama is a trademark of its owner; this project is not related to them.

## Author

Made by **Pablo Climent**, full-stack developer specialised in cybersecurity. More projects in [my portfolio](https://pcliment.is-a.dev/en/) · [LinkedIn](https://www.linkedin.com/in/pabloclimentsanfelix) · [GitHub](https://github.com/pablo7843)
