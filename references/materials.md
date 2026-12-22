# Materials and textures

A material is one line in `materials.json`:

`"oak": {"tex":"oak","bump":0.7,"color":"#ffffff","rough":0.5,"metal":0,"size":1.2,"bake":"#a5713f"}`

- `tex`: picture pair `web/tex/oak.webp` (colour) and `oak_n.webp` (relief). Leave out for a plain colour.
- `size`: how many metres one repeat of the picture covers. Measure it on the real product.
- `bump`: strength of the relief. 0.1 for plaster, 1 for brick. Too much looks like plastic.
- `rough`: 0.02 mirror, 0.15 glazed tile, 0.25 polished stone, 0.5 oiled wood, 0.9 plaster, 0.97 carpet.
- `metal`: 1 for bare metal only. Everything painted is 0.
- `color`: multiplies the picture. Use it for variants (walnut is the oak picture with a darker colour).
- `bake`: the average colour that light picks up when it bounces off. Red carpet makes a pinkish ceiling; this number does that. Keep it close to what is seen.

After editing: `node build.js export`. Changing `bake` or `size` affects the render: render again.

## Which way to get a texture

1. Use a built-in one, perhaps with another `color` or `size`.
2. Generate it in `model/tex.py`. Best for patterns (tiles, girih, carpet bands, bricks, planks): exact, seamless, free of licence questions, and you can match the person's own pattern. Follow an existing block: layers of noise for variation, a height picture, `save` and `normal`. Then `node build.js textures`.
3. Find a photographed one. Best for natural surfaces: marble, worn wood, concrete, fabric.

## Finding textures online

Search where everything is public domain (CC0), so the person may show and publish the result: ambientcg.com, polyhaven.com/textures, cgbookcase.com. On other sites read the licence of the individual texture and write it down; "free" often excludes redistribution, and this project redistributes the picture inside the HTML.

Search by what it is in reality ("oak veneer", "terrazzo", "honed travertine"), not by mood. Prefer entries that say seamless or tileable and give the real size. You need two pictures: colour (also called diffuse, albedo, base color) and normal. 1K is enough. Download only after the person agrees to the file and its source.

```
node build.js texture travertine path/to/unpacked/folder 2.0
```

The command finds the pictures by name, converts DirectX normals, tests the seams, and adds the material (last number: metres per repeat). Adjust `rough` and `bump` afterwards. If it reports a visible seam, choose another picture rather than blurring it.

## Making surfaces belong together

- No more than one strongly patterned surface per view. Let plain plaster surround it.
- Two or three woods at most, clearly lighter and darker, never almost the same.
- Nothing pure white (walls about 92 %) and nothing pure black: both break the light.
- Where two materials meet there is always something in reality: skirting, frame, joint, trim of 2 to 5 cm. The engine adds skirting and door frames; add a trim at every other change of material.
- Grain follows the long side of a piece. Tiles start from a wall, not from the middle of nowhere.
- Nothing hovers and nothing sinks in: contact shadows expose a 1 cm gap. Two surfaces at exactly the same place flicker; keep 2 mm between them.
- Look from 1.5 m and from 10 m. If you can count the repeats from far away, increase `size` or lower the contrast.
