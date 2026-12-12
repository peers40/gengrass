# GenGrass

Procedural grass. Pick a species, tune the clump, and export a skinned GLB that
sways in the wind.

![GenGrass showing a grass with its settings](docs/screenshot.png)

## Get started

**[Use it online](https://peers40.github.io/gengrass/)**, or download the repository
(**Code > Download ZIP** on GitHub, or `git clone`) and open `index.html` in a
current browser. There is no server, install or build step.

## User manual

### Make a clump of grass

1. Pick a species in the list on the right, or type in **Search species**.
2. **New seed** gives another individual of the same species. **Vary** also nudges
   the settings a little, and **Random** picks a species for you.
3. Fine-tune with the sliders, grouped as Clump, Blade, Stem, Seed head, Color, Wind and LOD.
   Open a group by clicking its name.

### Look at it

| Action | How |
| --- | --- |
| Turn, zoom, move the view | Drag, mouse wheel, right-drag |
| Frame the grass again | `F` |
| Pause or start the wind | **Wind** or `Space` |
| Show the bones | **Bones** or `B` |
| Show copies around it | **Patch** |
| Preview a level of detail | **LOD0**, **LOD1**, **LOD2** at the top (**Auto** switches by distance) |

The numbers at the top right are the height, and the triangles and bones of each level.

### Save it

- **Download GLB with LOD** writes the model with its wind animation and all levels of detail.
- **LOD0 only** writes the full-detail model alone.
- **PNG** saves a picture of the view.
- **Save JSON** keeps your settings; **Load JSON** brings them back.
- Adding `?species=wheat&seed=3` to the page address opens that grass directly.

## What is in the GLB

One binary glTF file:

- `LOD0` is the scene mesh. It is skinned to a bone chain per blade, culm, leaf,
  and seed head.
- `LOD1` and `LOD2` are in the file and referenced with `MSFT_lod`. Loaders that
  do not know that extension still import the full-detail rig.
- The `Wind` clip loops. `Wind_LOD1` and `Wind_LOD2` drive the other levels.
- Bone extras (`gengrass.flex`, `phase`, `whip`, `along`) describe how the clip
  was built, so another tool can drive the same rig itself.

## Command line

For scripts and batch work. Needs Node.js, no packages:

```bash
node cli.js --list
node cli.js --preset wheat --seed 3 --out wheat.glb
node cli.js --preset corn --no-lod --out corn.glb
node cli.js --options plant.json --out plant.glb
```

`--options` takes a JSON file saved from the page, or a request such as
`{"preset":"wheat","seed":3,"options":{"clump":{"blades":8}}}`.

## Files

- `js/` holds plain scripts that share one global object, `GG`. `index.html`
  loads them in order; `node-load.js` does the same for Node. A new script has
  to be added to both (only to `index.html` if it needs the browser).
- `vendor/three.js` is three.js 0.170.0 with GLTFExporter, GLTFLoader,
  OrbitControls and `SkeletonUtils.clone`, packed into one plain script that
  defines the global `THREE`.

`node --test test/generate.test.js` checks every species, the wind rig, and a
GLB round-trip.

## License

[MIT](LICENSE). The bundled three.js has its own MIT license, in
[vendor/LICENSE-three.txt](vendor/LICENSE-three.txt).
