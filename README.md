<img src="images/header.png" alt="Company Logo" height="32"/>

# Vector Tiles in Leaflet

Add a layer to your Leaflet app that displays [MapTiler SDK](https://docs.maptiler.com/sdk-js/) basemaplayer!

**MapTiler SDK JS** is an extension of MapLibre GL JS, fully backward compatible, tailored for MapTiler Cloud, and with plenty of extra features, including **TypeScript** support!

[![](https://img.shields.io/npm/v/@maptiler/leaflet-maptilersdk?style=for-the-badge&labelColor=D3DBEC&color=f2f6ff&logo=npm&logoColor=333359)](https://www.npmjs.com/package/@maptiler/leaflet-maptilersdk) ![](https://img.shields.io/badge/-white?style=for-the-badge&logo=javascript)![](https://img.shields.io/badge/-white?style=for-the-badge&logo=typescript)

---

📖 [Documentation](https://docs.maptiler.com/leaflet/#maptiler-sdk-layer-vector-tiles-layer) &nbsp; 📦 [NPM Package](https://www.npmjs.com/package/@maptiler/leaflet-maptilersdk) &nbsp; 🌐 [Website](https://www.maptiler.com/) &nbsp; 🔑 [Get API Key](https://cloud.maptiler.com/account/keys/)

---

<br>

<details> <summary><b>Table of Contents</b></summary>
<ul>
<li><a href="#-installation">Installation</a></li>
<li><a href="#-basic-usage">Basic Usage</a></li>
<li><a href="#-related-examples">Examples</a></li>
<li><a href="#-api-reference">API Reference</a></li>
<li><a href="#-support">Support</a></li>
<li><a href="#-contributing">Contributing</a></li>
<li><a href="#-license">License</a></li>
<li><a href="#-acknowledgements">Acknowledgements</a></li>
</ul>
</details>

<p align="center">   <img src="images/leaflet-maptilersdk.jpg" alt="MapTiler vector map displayed with Leaflet" width="80%"/>  <br />  <a href="https://docs.maptiler.com/leaflet/examples/vector-tiles-in-leaflet-js/">See live interactive demo</a> </p>
<br>

## 📦 Installation

### From NPM

```shell
npm install @maptiler/leaflet-maptilersdk leaflet@2
```

This plugin requires Leaflet 2, which is a peer dependency. If your app uses Leaflet 1.x, stay on version 4:

```shell
npm install @maptiler/leaflet-maptilersdk@4
```

The plugin uses MapTiler SDK v5 (MapLibre GL JS v6), installed with it.

### From CDN with the ES module bundle

The ES module bundle imports `leaflet` and `@maptiler/sdk`, so an import map points them to Leaflet's ES module build and to the MapTiler SDK's own ES module bundle, which the page imports as well:

```html
<link rel="stylesheet" href="https://unpkg.com/leaflet@2.0.0-beta.6/dist/leaflet.css" />
<link href="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.css" rel="stylesheet" />

<script type="importmap">
  {
    "imports": {
      "leaflet": "https://unpkg.com/leaflet@2.0.0-beta.6/dist/leaflet.js",
      "@maptiler/sdk": "https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.min.mjs"
    }
  }
</script>

<script type="module">
  import * as L from "leaflet";
  import { maptilerLayer, MapStyle } from "https://cdn.maptiler.com/leaflet-maptilersdk/<VERSION>/leaflet-maptilersdk.min.mjs";

  const map = new L.Map("map").setView([46.948, 7.447], 13);

  maptilerLayer({
    // Get your free API key at https://cloud.maptiler.com
    apiKey: "YOUR_MAPTILER_API_KEY",
    style: MapStyle.STREETS,
  }).addTo(map);
</script>
```

With ES modules there is no global `L`: import Leaflet and the plugin's exports by name, as above.

`<VERSION>` is a release version prefixed with `v`, such as `v5.0.0`.

### From CDN with the UMD bundle

```html
<!-- MapTiler SDK -->
<script src="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.umd.min.js"></script>
<link
  href="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.css"
  rel="stylesheet"
/>

<!-- Leaflet plugin for MapTiler SDK Layers -->
<script src="https://cdn.maptiler.com/leaflet-maptilersdk/v5.0.0/leaflet-maptilersdk.umd.min.js"></script>
```

The UMD bundle expects the MapTiler SDK v5 UMD bundle to be loaded first. See the [MapTiler SDK changelog](https://github.com/maptiler/maptiler-sdk-js/blob/main/CHANGELOG.md) for the MapLibre worker files and CSP directives (`worker-src 'self' blob: https://cdn.maptiler.com`) that SDK v5 needs.

<br>

## 🚀 Basic Usage

### From ES module using `import`

We use the [Vite vanilla JS app](https://vitejs.dev/guide/) as a starting point for the following examples.

Leaflet 2's ES modules have no global `L` object, so import what you need from Leaflet and from the plugin by name:

```js
// import Leaflet and its style
import { LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

// Import some elements from the Leaflet-MapTiler Plugin
import { Language, MaptilerLayer, maptilerLayer, MapStyle } from "@maptiler/leaflet-maptilersdk";

// Import your custom style,
// depending on your configuration, you may have to change how this is done
import "./style.css";
```

Then, in the Vite vanilla app, we would have to do exactly like in regular vanilla JS:

```js
// Center the map on Manhattan, zoom level 13
const map = new LeafletMap("map").setView([40.7468, -73.98775], 13);

// Add a marker with a popup
new Marker([40.7468, -73.98775]).bindPopup("Hello <b>Leaflet with MapTiler SDK</b>").addTo(map).openPopup();

// Create a MapTiler Layer inside Leaflet
const mtLayer = new MaptilerLayer({
  // Get your free API key at https://cloud.maptiler.com
  apiKey: "YOUR_MAPTILER_API_KEY",
}).addTo(map);

// Alternatively, we can call the factory function (mind the lowercase `m`):
// const mtLayer = maptilerLayer({ apiKey: "YOUR_MAPTILER_API_KEY" }).addTo(map);
```

### From ES module, the _async_ way

Some frontend frameworks are very opinionated regarding Server-Side-rendering and will attempt to perform it; that's the case of [Next.js](https://nextjs.org/). But Leaflet does not play well with it because there are some direct calls to the global `window` object, and this would crash on a server. The fix consists of importing Leaflet dynamically, and then `@maptiler/leaflet-maptilersdk` can also be imported.

The React lifecycle `.componentDidMount()` of a class component of the `useEffect []` functional equivalent is only called on the frontend when the component is ready. It's a good moment to dynamically import Leaflet because the `window` globale object is accessible:

```js
useEffect(() => {
  // A self-callable async function because importing packages dynamically is an async thing to do
  (async () => {
    // dynamic import of Leaflet
    const L = await import("leaflet");

    // dynamic import of the library
    const leafletmaptilersdk = await import("@maptiler/leaflet-maptilersdk");

    // Creating the Leaflet map
    const map = new L.LeafletMap(containerRef.current).setView([51.505, -0.09], 10);

    // Creating the MapTiler Layer
    const mtLayer = new leafletmaptilersdk.MaptilerLayer({
      apiKey: "YOUR_MAPTILER_API_KEY",
    }).addTo(map);
  })();
}, []);
```

### From CDN with the UMD bundle

The UMD _leaflet-maptilersdk_ bundle is not packaged with Leaflet nor with MapTiler SDK, so those will have to be imported as `<script>` separately in the `<head>` HTML element as follows.

Leaflet 2 is published as ES modules. To use it with a plain `<script>` tag, load its `leaflet-global.js` build, which defines the global `L` object:

```html
<!-- Leaflet -->
<link rel="stylesheet" href="https://unpkg.com/leaflet@2.0.0-beta.6/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@2.0.0-beta.6/dist/leaflet-global.js"></script>

<!-- MapTiler SDK -->
<script src="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.umd.min.js"></script>
<link
  href="https://cdn.maptiler.com/maptiler-sdk-js/v5.0.0/maptiler-sdk.css"
  rel="stylesheet"
/>

<!-- Leaflet plugin for MapTiler SDK Layers -->
<script src="https://cdn.maptiler.com/leaflet-maptilersdk/v5.0.0/leaflet-maptilersdk.umd.min.js"></script>
```

Then, in the HTML `<body>`, declare the container that will host the map:

```html
<div id="map"></div>
```

Finally, add a `<script>` to initialize the Leaflet Map that contains a MapTiler SDK Layer:

```js
// Center the map on Manhattan, zoom level 13
const map = new L.Map("map").setView([40.7468, -73.98775], 13);

// Add a marker with a popup
new L.Marker([40.7468, -73.98775]).bindPopup("Hello <b>Leaflet with MapTiler SDK</b>!<br>Whoa, it works!").addTo(map).openPopup();

// Create a MapTiler Layer inside Leaflet
const mtLayer = new L.maptiler.MaptilerLayer({
  // Get your free API key at https://cloud.maptiler.com
  apiKey: "YOUR_MAPTILER_API_KEY",
}).addTo(map);
```

Leaflet 2 creates objects with `new` and no longer has lowercase factory functions such as `L.map()`. This plugin still exports its `maptilerLayer()` factory function, so code written for earlier versions keeps working.  
The following are all yielding the same result:

- `const mtLayer = new L.maptiler.MaptilerLayer( options )` (mind the uppercase `M`, it's a class)
- `const mtLayer = L.maptiler.maptilerLayer( options )` (mind the lowercase `m`, it's a factory function)
- `const mtLayer = new leafletmaptilersdk.MaptilerLayer( options )` (mind the upper case `M`, it's a class)
- `const mtLayer = leafletmaptilersdk.maptilerLayer( options )` (mind the lowercase `m`, it's a factory function)

<br>

## 💡 Related Examples

- [Use Leaflet JS with Vector Tiles](https://docs.maptiler.com/leaflet/examples/vector-tiles-in-leaflet-js/)
- [Display thousands of polygons in Leaflet](https://docs.maptiler.com/leaflet/examples/helpers-polygon/)
- [Plotting thousands or millions of points in Leaflet](https://docs.maptiler.com/leaflet/examples/helpers-point/)

Check out the full list of [MapTiler Leaflet examples](https://docs.maptiler.com/leaflet/examples/)

<br>

## 📘 API Reference

This reference uses the names the plugin exports, as you import them in ES modules:

```js
import { MaptilerLayer, maptilerLayer, MapStyle, Language } from "@maptiler/leaflet-maptilersdk";
```

With the ES module bundle from the CDN, import the same names from its URL. With the UMD bundle and `<script>` tags, find them on the global `L.maptiler` object, such as `L.maptiler.MapStyle.STREETS`, or on the global `leafletmaptilersdk` object.

### Constructor and Factory function

The option object passed to the factory function `maptilerLayer` or to the constructor `MaptilerLayer` is then passed to the constructor of the Maptiler SDK `Map` class. Read more about the possible options on our [SDK documentation](https://docs.maptiler.com/sdk-js/api/map/).

Here are the major options:

- `geolocate`: [boolean] if `true`, will locate the user and center the map accordingly. Note that Leaflet still requires the use of `.setView()`, but this will be ignored. Default: `false`.
- `language`: [string] the language of the map labels, such as `Language.ENGLISH`. By default, the labels are in the language the style defines. See the [MapTiler SDK languages](https://docs.maptiler.com/sdk-js/api/languages/) for more.
  <details>
    <summary>➡️ See the list of possible languages ⬅️</summary>

  - `Language.STYLE` the language defined by the style (default)
  - `Language.STYLE_LOCK` keeps the language of the style and prevents any further change. Only use it in the constructor.
  - `Language.AUTO` the language of the browser
  - `Language.VISITOR` the language of the browser, together with the default name (OSM's `name`, often the local name)
  - `Language.VISITOR_ENGLISH` English, together with the default name
  - `Language.LATIN` the default language in the Latin charset
  - `Language.NON_LATIN` the default language in the non-Latin charset
  - `Language.LOCAL` the local language of each country

  And each of these languages as `Language.<NAME>`: `ALBANIAN`, `AMHARIC`, `ARABIC`, `ARMENIAN`, `AZERBAIJANI`, `BASQUE`, `BELARUSIAN`, `BENGALI`, `BOSNIAN`, `BRETON`, `BULGARIAN`, `CATALAN`, `CHINESE`, `CLASSICAL_LATIN`, `CORSICAN`, `CROATIAN`, `CZECH`, `DANISH`, `DUTCH`, `ENGLISH`, `ESPERANTO`, `ESTONIAN`, `FINNISH`, `FRENCH`, `FRISIAN`, `GEORGIAN`, `GERMAN`, `GREEK`, `HEBREW`, `HINDI`, `HUNGARIAN`, `ICELANDIC`, `INDONESIAN`, `IRISH`, `ITALIAN`, `JAPANESE`, `JAPANESE_2018`, `JAPANESE_HIRAGANA`, `JAPANESE_KANA`, `JAPANESE_LATIN`, `KANNADA`, `KAZAKH`, `KOREAN`, `KOREAN_LATIN`, `KURDISH`, `LATVIAN`, `LITHUANIAN`, `LUXEMBOURGISH`, `MACEDONIAN`, `MALAYALAM`, `MALTESE`, `NORWEGIAN`, `OCCITAN`, `PERSIAN`, `POLISH`, `PORTUGUESE`, `PUNJABI`, `ROMANIAN`, `ROMANSH`, `RUSSIAN`, `SCOTTISH_GAELIC`, `SERBIAN_CYRILLIC`, `SERBIAN_LATIN`, `SIMPLIFIED_CHINESE`, `SLOVAK`, `SLOVENE`, `SPANISH`, `SWEDISH`, `TAMIL`, `TELUGU`, `THAI`, `TRADITIONAL_CHINESE`, `TURKISH`, `UKRAINIAN`, `VIETNAMESE`, `WELSH`, `WESTERN_PUNJABI`.

  </details>

- `style`: [string | style definition] MapTiler has created many professional-looking styles that suit the majority of use cases. Directly from the constructor, you can specify the short style ID. Alternatively, a style URL or a complete style definition object can also be used. Default: `MapStyle.STREETS`. See the [MapTiler SDK map styles](https://docs.maptiler.com/sdk-js/api/map-styles/) for more.
  <details>
    <summary>➡️ See the list of the MapTiler style IDs ⬅️</summary>

  - `MapStyle.STREETS`, reference style for navigation and city exploration
    - `MapStyle.STREETS.DARK` (variant)
    - `MapStyle.STREETS.PASTEL` (variant)
  - `MapStyle.SATELLITE` reference style satellite and airborne imagery
    - `MapStyle.SATELLITE.DARK` (variant)
  - `MapStyle.HYBRID` reference style satellite and airborne imagery with labels
    - `MapStyle.HYBRID.DARK` (variant)
  - `MapStyle.OUTDOOR` reference style for adventure
    - `MapStyle.OUTDOOR.DARK` (variant)
  - `MapStyle.WINTER` reference style for winter adventure
    - `MapStyle.WINTER.DARK` (variant)
  - `MapStyle.DATAVIZ`, the perfect style for data visualization, with very little noise
    - `MapStyle.DATAVIZ.DARK` (variant)
    - `MapStyle.DATAVIZ.LIGHT` (variant)
  - `MapStyle.BACKDROP`, great style for data visualization when hillshading matters
    - `MapStyle.BACKDROP.DARK` (variant)
    - `MapStyle.BACKDROP.LIGHT` (variant)
  - `MapStyle.BASE` reference style for minimalist design and general purpose
    - `MapStyle.BASE.DARK` (variant)
    - `MapStyle.BASE.LIGHT` (variant)
  - `MapStyle.BRIGHT` reference style for high contrast navigation
    - `MapStyle.BRIGHT.DARK` (variant)
    - `MapStyle.BRIGHT.LIGHT` (variant)
    - `MapStyle.BRIGHT.PASTEL` (variant)
  - `MapStyle.TOPO` reference style for topographic study
    - `MapStyle.TOPO.DARK` (variant)
    - `MapStyle.TOPO.PASTEL` (variant)
    - `MapStyle.TOPO.TOPOGRAPHIQUE` (variant)
  - `MapStyle.OCEAN` reference style with bathymetric highlights
    - `MapStyle.OCEAN.DARK` (variant)
  - `MapStyle.LANDSCAPE` reference style terrain map for data overlays and visualisations
    - `MapStyle.LANDSCAPE.DARK` (variant)
    - `MapStyle.LANDSCAPE.VIVID` (variant)
  - `MapStyle.AQUARELLE` reference style watercolor map for creative use
    - `MapStyle.AQUARELLE.DARK` (variant)
    - `MapStyle.AQUARELLE.VIVID` (variant)
  - `MapStyle.OPENSTREETMAP` reference style for the classic OSM look
    - `MapStyle.OPENSTREETMAP.DARK` (variant)

  You can also easily [create your custom map style](https://maptiler.com/cloud/customize/)
  </details>

- `apiKey`: [string] your MapTiler Cloud API key. Default: empty string

The `MaptilerLayer` constructor and/or `maptilerLayer` factory function returns a Leaflet Maptiler layer that we will call `mtLayer`.

### Methods

#### `.addTo(map)`

The same behavior as `.addTo` on any Leaflet layer: this adds the layer to a given
map or group.

#### `.getMaptilerSDKMap(): Map`

Returns the MapTiler SDK `Map` instance inside the layer.

#### `.setStyle(s)`

Update the style with a style ID, style URL, or style definition. The easiest is to use a built-in style ID such as listed above with the form `MapStyle.STREETS`.

#### `.setLanguage(l)`

Update the map language. For this, the best is to use a built-in language shorthand with the form `Language.JAPANESE`, such as listed above.

#### Methods to add vector layers

We have added an even easier way to use the MapTiler SDK [vector layer helpers](https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers), directed under the instance of the custom Leaflet layer. You can now call `.addPolyline`, `.addPolygon`, `.addPoint`, and `.addHeatmap` using a path to a file or the ID of a dataset hosted on MapTiler Cloud.  
Let's see an example:

```js
import { LeafletMap } from "leaflet";
import { MaptilerLayer, MapStyle } from "@maptiler/leaflet-maptilersdk";

// Init the map
const map = new LeafletMap("map").setView([38.924, -77.019], 16);

// Creating and mounting the MapTiler SDK Layer
const mtLayer = new MaptilerLayer({
  apiKey: "YOUR_MAPTILER_API_KEY",
  style: MapStyle.BACKDROP.DARK,
}).addTo(map);

// The custom event "ready" is triggered by the MaptilerLayer when the internal
// MapTiler Map instance is fully loaded and can be added more layers
mtLayer.on("ready", () => {
  // Leverage the MapTiler SDK layer helpers to add polyline / point / polygon / heatmap layers easily
  mtLayer.addPolyline({
    // A MapTiler Cloud dataset ID, or URL to GeoJSON/GPX/KML
    data: "https://docs.maptiler.com/sdk-js/examples/helper-polyline-gpx/run.gpx",
    lineColor: "#008888", // optional
    outline: true, // optional
    outlineWidth: 2, // optional
  });
});
```

Here is the result, a run in Washington, DC, displayed on the dark Backdrop MapTiler style:
![PolyLine on top of MapTiler Dark map](images/sdk_helpers.jpg)

### Events

#### `"ready"`

The `"ready"` event is triggered when the internal MapTiler SDK Map instance is fully loaded and can accept some more layers to be added. This corresponds to the MapTiler SDk and MapLibre `load` event.

<br>

## 💬 Support

- 📚 [Documentation](https://docs.maptiler.com/leaflet/#maptiler-sdk-layer-vector-tiles-layer) - Comprehensive guides and API reference
- ✉️ [Contact us](https://maptiler.com/contact) - Get in touch or submit a request
- 🐦 [Twitter/X](https://twitter.com/maptiler) - Follow us for updates

<br>

---

<br>

## 🤝 Contributing

We love contributions from the community! Whether it's bug reports, feature requests, or pull requests, all contributions are welcome:

- Fork the repository and create your branch from `main`
- If you've added code, add tests that cover your changes
- Ensure your code follows our style guidelines
- Give your pull request a clear, descriptive summary
- Open a Pull Request with a comprehensive description

### Run the demos

1. Create a `.env.local` file at the root of the repo (git ignores it) with your MapTiler API key: `VITE_MAPTILER_API_KEY=YOUR_KEY`.
2. Run `npm run dev`.
3. Open the printed URL.

Instead of `.env.local`, you can add `?key=YOUR_KEY` to a demo URL once, and the browser stores the key for all demos. If several keys are set, the demos use the first of: the key in `.env.local`, the key stored in the browser, the `key` URL parameter.

### Bug Reports & Feature Requests

Please use the [issue tracker](https://github.com/maptiler/leaflet-maptilersdk/issues) to report any bugs or file feature requests.

<br>

## 📄 License

This project is licensed under the MapTiler SDK Leaflet Module – see the [LICENSE](./LICENSE.md) file for details.

<br>

## 🙏 Acknowledgements

This project is built on the shoulders of giants:

- [MapTiler SDK JS](https://www.maptiler.com/interactive-maps/) – The open-source mapping library
- [Leaflet](https://leafletjs.com/) – an open-source JavaScript library for mobile-friendly interactive maps

<br>

<p align="center" style="margin-top:20px;margin-bottom:20px;"> <a href="https://cloud.maptiler.com/account/keys/" style="display:inline-block;padding:12px 32px;background:#F2F6FF;color:#000;font-weight:bold;border-radius:6px;text-decoration:none;"> Get Your API Key <sup style="background-color:#0000ff;color:#fff;padding:2px 6px;font-size:12px;border-radius:3px;">FREE</sup><br /> <span style="font-size:90%;font-weight:400;">Start building with 100,000 free map loads per month ・ No credit card required.</span> </a> </p>

<br>

<p align="center"> 💜 Made with love by the <a href="https://www.maptiler.com/">MapTiler</a> team <br />
<p align="center">
  <a href="https://www.maptiler.com/">Website</a> •
  <a href="https://docs.maptiler.com/leaflet/#maptiler-sdk-layer-vector-tiles-layer">Documentation</a> •
  <a href="https://github.com/maptiler/leaflet-maptilersdk">GitHub</a>
</p>
