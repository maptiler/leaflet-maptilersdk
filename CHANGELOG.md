# MapTiler Client Changelog

## Next
### ⚠️ Breaking Changes
- Updates `@maptiler/sdk` to v5 (MapLibre GL JS v6). With the UMD bundle, load the MapTiler SDK v5 UMD bundle. Sites with a Content Security Policy need `worker-src 'self' blob: https://cdn.maptiler.com`, see the [MapTiler SDK changelog](https://github.com/maptiler/maptiler-sdk-js/blob/main/CHANGELOG.md).
- Requires Leaflet 2, now a peer dependency (`^2.0.0-beta`). Apps on Leaflet 1.x stay on version 4 of the plugin.
- No longer depends on `@types/leaflet`, as Leaflet 2 ships its own types.
- With `<script>` tags, load Leaflet's `dist/leaflet-global.js` instead of `dist/leaflet.js`.
- Removes the `maptilerLayer()` factory function, as Leaflet 2 removed its own factory functions such as `L.map()`. Use `new MaptilerLayer()` instead.

### ✨ New Features
- Adds an ES module build on the MapTiler CDN, `leaflet-maptilersdk.min.mjs`, to import the plugin straight from a browser without a bundler. As with the UMD bundle, Leaflet and `@maptiler/sdk` are not bundled: an import map points them to Leaflet's ES module build and to the SDK's ES module bundle on the CDN (`maptiler-sdk.min.mjs`).

### Others
- `MaptilerLayer` is now an ES class extending Leaflet's `Layer`.
- `addHeatmap`, `addPolygon`, `addPoint`, `addPolyline` and `takeScreenshot` are now regular methods of `MaptilerLayer`.
- Adds the `maptilerLogo` option to the `MaptilerLayerOptions` type.
- Fixes a crash when the Leaflet map was created with `attributionControl: false`.
- Imports Leaflet as a namespace (`import * as L`), as Leaflet's ES module build has no default export.
- No longer uses `map.transform` and `style.sourceCaches`, removed in MapLibre v6: the layer size is checked against the map canvas, and the TileJSON for the logo is found from the style's sources.
- Turns off MapTiler SDK's own attribution control with `forceNoAttributionControl`, as the SDK ignores `attributionControl: false`. The attribution is shown by Leaflet's attribution control.
- Readme: fixes the UMD bundle file name (`leaflet-maptilersdk.umd.min.js`, `leaflet-maptilersdk.js` is not on the CDN).
- Readme: updates the examples to Leaflet 2.
- Readme: fixes the names in the API reference (`L.maptiler.Language`, `L.maptiler.MapStyle`, `getMaptilerSDKMap()`), and updates its lists of languages and map styles to MapTiler SDK v5.
- Demos use Leaflet 2 and MapTiler SDK v5 as ES modules from the local packages, and import the plugin from its source, except the two demos of the CDN builds: the ES module build and the UMD bundle.
- Demos read the MapTiler API key from `VITE_MAPTILER_API_KEY` in a git-ignored `.env.local` at the root of the repo.

## 4.2.0
- Support @maptiler/sdk v4: the dependency range is now `3.2.3 - 4`, so new installs get SDK v4 (4.2.1), while an app that depends on SDK v3 keeps using it. See the [SDK changelog](https://github.com/maptiler/maptiler-sdk-js/blob/main/CHANGELOG.md#400) for what changed in v4.
- With SDK v4, the re-exported `MapStyle` points to the new v4 map styles: `MapStyle.STREETS`, `OUTDOOR`, `WINTER`, `SATELLITE`, `HYBRID`, `TOPO`, `DATAVIZ`, `BACKDROP`, `OCEAN`, `AQUARELLE` and `LANDSCAPE` now look different, and `MapStyle.STREETS.LIGHT`, `MapStyle.STREETS.NIGHT` and `MapStyle.TOPO.SHINY` no longer exist. The default style, used when no `style` is given, is unchanged. To keep the previous styles, either use their `_V2` names with SDK v4 (for example `MapStyle.STREETS_V2.LIGHT`), or add `@maptiler/sdk@3` to your own dependencies.
- Fix the MapTiler logo not being shown when the style's TileJSON asks for it (`@maptiler/sdk` v3.10.1 and later)
- Fix `Cannot read properties of undefined (reading 'setCenter')` when the layer is added while the map view reaches beyond the north or south edge of the world, for example at a low zoom on a tall screen. The basemap stayed blank. Fixes [#35](https://github.com/maptiler/leaflet-maptilersdk/issues/35)
- Fix `Cannot read properties of null (reading 'containerPointToLayerPoint')` and `(reading 'getZoom')` when the layer is removed right after the map moved, zoomed or was resized. Fixes [#39](https://github.com/maptiler/leaflet-maptilersdk/issues/39) and [#44](https://github.com/maptiler/leaflet-maptilersdk/issues/44)
- Remove the MapTiler logo together with the layer, so it no longer stays on the map or shows twice when the layer is added again, and no longer throws when the layer is removed while the logo loads

## 4.1.1
- Constrain maxbounds on Leaflet to those of MapLibre / Maptiler ensure layers are reconclied in terms of position properly. Fixes [30](https://github.com/maptiler/leaflet-maptilersdk/issues/30)

## 4.1.0
- Update @maptiler/sdk to the latest version

## 4.0.3
- Move @leaflet/types to dependencies to ensure they're included when project is installed.

## 4.0.2
- Fix ES release to use correct declarations


## 4.0.1
- Fix ES release to include correct declarations files


## 4.0.0
### Other
- Updated with SDK v3 (rc) that in theory supports globe, though this is not enabled in the Leaflet plugin due to inherent limitations of Leaflet


### 3.0.0
### Others
- Update MapTiler SDK to v2


## 2.0.0
### New Features
- Major rework of the library to nmake it fully compatible with ES module installable from NPM, yet designed to be fully backward compatible and still usable from CDN/UMD
- The custom layer exposes the MapTiler SDK layer helpers to make it easy to add polyline/point/polygon/heatmap layers
- The custom layer now has a "ready" event that happens when the internal MapTiler SDK Map instance is fully loaded


## 1.0.0
### New Features
- First release. This was essentially a fork of the [MapLibre version](https://github.com/maplibre/maplibre-gl-leaflet) adapted to MapTiler SDK.
