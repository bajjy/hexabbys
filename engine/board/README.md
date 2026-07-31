# Board configuration

The board is split into two independent catalogs:

- `terrain.js` defines what one hex does.
- `tile-config.js` defines how twelve labeled hexes form a physical tile and how complete tiles form a field.

## Add or change terrain

Edit `TERRAIN_CONFIG` in `terrain.js`.

Every entry has:

- a stable machine ID such as `forest`;
- `nameKey` and `descriptionKey` pointing to `../i18n/strings.en.js`;
- `kind`: `landscape` or `facility`;
- mechanical properties such as `moveCost`, `impassable`, `blocksSight`, or a roll modifier.

Do not place visible English text in this file. Add it to the translation catalog.

## Change a tile face

Edit `DIGITAL_TILE_FACE_CONFIG` in `tile-config.js`.

Each face has a stable `id`, a `nameKey`, and a `cells` map:

```text
{
  id: "exampleFace",
  nameKey: "tileFace.exampleFace.name",
  cells: {
    C4: "forest",
    C8: "fortification"
  }
}
```

Cells omitted from the map use the configured Starting Tile terrain (`plain`). Cell labels are the
visible physical labels `C1` through `C12`; they are not zero-based array indexes.

## Change generation probabilities

Edit only `TILE_GENERATION_CONFIG`:

- `ordinaryTilesPerPlayer`: how many hidden Map Tiles each player contributes;
- `defaultSeed`: deterministic fallback seed;
- `startTile`: Starting Tile terrain and translated display-name key;
- `dwelling.chance`: probability from `0` to `1`;
- `dwelling.cell`: visible cell receiving the generated Dwelling;
- `dwelling.terrainId`: facility placed there.

The face payload is fixed when the scenario is created. Revealing a tile never rerolls it.

## Change field geometry

`TILE_SHAPE` is authoritative and should match `references/single_tile.png`.
`FIELD_LAYOUTS` contains whole-tile lattice coordinates for the verified two- and three-player fields.
Changing these coordinates changes physical adjacency and must be checked against the reference images
and equidistance tests.
