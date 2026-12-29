// Namespace import, as Leaflet's ES module build (used by the ES module CDN bundle through an import map) has no default export
import * as L from "leaflet";
import {
  type HeatmapLayerOptions,
  type LanguageInfo,
  type MapStyleVariant,
  type PointLayerOptions,
  type PolygonLayerOptions,
  type PolylineLayerOptions,
  type ReferenceMapStyle,
  type StyleSpecification,
  type GeolocationType,
  Map as MapSDK,
  helpers,
} from "@maptiler/sdk";
import { name, version } from "../package.json";
export { Language, MapStyle } from "@maptiler/sdk";

/**
 * A Maptiler Layer for Leaflet consists in adding a MapTiler SDK Map
 * inside of Leaflet as a custom layer.
 */
interface MaptilerLayerInterface extends L.Layer {
  /**
   * Get the Maptiler Map instance out of the layer.
   * This can be convenient to add further events and logic.
   */
  getMaptilerSDKMap: () => MapSDK;

  /**
   * Get the HTML Canvas element where the MapTiler Map is
   * instantiated.
   */
  getCanvas: () => HTMLCanvasElement;

  /**
   * Set the style of the internal MapTiler Map instance.
   * The style can be one of the built-in list (as in `MaptilerStyle`)
   * or a raw URL.
   */
  setStyle: (s: null | ReferenceMapStyle | MapStyleVariant | StyleSpecification | string) => void;

  /**
   * Set the language of the map from the built-in list of
   * supported languages (see `Language`)
   */
  setLanguage: (l: LanguageInfo | string) => void;

  /**
   * Add a heatmap layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addHeatmap: (options: HeatmapLayerOptions) => {
    heatmapLayerId: string;
    heatmapSourceId: string;
  };

  /**
   * Add a polygon layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addPolygon: (options: PolygonLayerOptions) => {
    polygonLayerId: string;
    polygonOutlineLayerId: string;
    polygonSourceId: string;
  };

  /**
   * Add a point layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addPoint: (options: PointLayerOptions) => {
    pointLayerId: string;
    clusterLayerId: string;
    labelLayerId: string;
    pointSourceId: string;
  };

  /**
   * Add a polyline layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addPolyline: (options: PolylineLayerOptions) => Promise<{
    polylineLayerId: string;
    polylineOutlineLayerId: string;
    polylineSourceId: string;
  }>;

  /**
   * Take a screenshot of the displayed map.
   * Read more about this feature at
   * https://github.com/maptiler/maptiler-sdk-js#take-screenshots-programmatically
   */
  takeScreenshot: (options?: {
    download?: boolean;
    filename?: string;
  }) => Promise<Blob>;
}

/**
 * Options to create a MaptilerLayer
 */
export type MaptilerLayerOptions = {
  /**
   * Maptiler Cloud API key
   */
  apiKey: string;
  /**
   * Style hosted on MapTiler Cloud or raw URL.
   * Default: MapTiler Streets style
   */
  style?: ReferenceMapStyle | MapStyleVariant | StyleSpecification | string;
  /**
   * Language for the map to display
   * Default: uses the language as defined in the style
   */
  language?: LanguageInfo | string;

  /**
   * If the value is `true` or `"POINT"` then the positionning uses the MapTiler Cloud
   * Geolocation to find the non-GPS location point.
   *
   * If the value is `"COUNTRY"` then the map is centered around the bounding box of the country.
   *
   * If the value is `false`, no geolocation is performed and the map centering and zooming depends on other options or on
   * the built-in defaults.
   *
   * Default: `false`
   */
  geolocate?: (typeof GeolocationType)[keyof typeof GeolocationType] | boolean;
};

/**
 * A Maptiler Layer for Leaflet consists in adding a MapTiler SDK Map
 * inside of Leaflet as a custom layer.
 */
export const MaptilerLayer = L.Layer.extend({
  options: {
    updateInterval: 32,
    // How much to extend the overlay view (relative to map size)
    // e.g. 0.1 would be 10% of map view in each direction
    padding: 0.1,
    // whether or not to register the mouse and keyboard
    // events on the maptiler sdk overlay
    interactive: false,
    // set the tilepane as the default pane to draw gl tiles
    pane: "tilePane",
  },

  map: null,

  initialize: function (options: unknown) {
    L.setOptions(this, options);

    // setup throttling the update event when panning
    this._throttledUpdate = L.Util.throttle(this._update, this.options.updateInterval, this);
  },

  onAdd: function (map: L.Map) {
    if (!this._container) {
      this._initContainer();
    }

    const paneName = this.getPaneName();
    map.getPane(paneName)?.appendChild(this._container);

    this._initMaptilerSDK();

    this._offset = this._map.containerPointToLayerPoint([0, 0]);

    // work around https://github.com/mapbox/mapbox-gl-leaflet/issues/47
    if (map.options.zoomAnimation) {
      L.DomEvent.on(
        // @ts-ignore
        map._proxy,
        L.DomUtil.TRANSITION_END,
        this._transitionEnd,
        this,
      );
    }

    // Adding MapTiler attribution
    map.attributionControl.addAttribution(
      '\u003ca href="https://www.maptiler.com/copyright/" target="_blank"\u003e\u0026copy; MapTiler\u003c/a\u003e \u003ca href="https://www.openstreetmap.org/copyright" target="_blank"\u003e\u0026copy; OpenStreetMap contributors\u003c/a\u003e',
    );
  },

  onRemove: function (map: L.Map) {
    if (this._map._proxy && this._map.options.zoomAnimation) {
      L.DomEvent.off(this._map._proxy, L.DomUtil.TRANSITION_END, this._transitionEnd, this);
    }
    const paneName = this.getPaneName();
    map.getPane(paneName)?.removeChild(this._container);

    this._maptilerLink?.remove();
    this._maptilerLink = null;

    this._maptilerMap.remove();
    this._maptilerMap = null;
  },

  getEvents: function () {
    return {
      move: this._throttledUpdate, // sensibly throttle updating while panning
      zoomanim: this._animateZoom, // applys the zoom animation to the <canvas>
      zoom: this._pinchZoom, // animate every zoom event for smoother pinch-zooming
      zoomstart: this._zoomStart, // flag starting a zoom to disable panning
      zoomend: this._zoomEnd,
      resize: this._resize,
    };
  },

  getMaptilerSDKMap: function (): MapSDK {
    return this._maptilerMap;
  },

  getCanvas: function (): HTMLCanvasElement {
    return this._maptilerMap.getCanvas();
  },

  getSize: function (): L.Point {
    return (this._map as L.Map).getSize().multiplyBy(1 + this.options.padding * 2);
  },

  getBounds: function (): L.LatLngBounds {
    const halfSize = this.getSize().multiplyBy(0.5);
    const center = this._map.latLngToContainerPoint(this._map.getCenter());
    return L.latLngBounds(
      this._map.containerPointToLatLng(center.subtract(halfSize)),
      this._map.containerPointToLatLng(center.add(halfSize)),
    );
  },

  getContainer: function (): HTMLDivElement {
    return this._container;
  },

  // returns the pane name set in options if it is a valid pane, defaults to tilePane
  getPaneName: function (): string {
    return this._map.getPane(this.options.pane) ? this.options.pane : "tilePane";
  },

  setStyle: function (s: null | ReferenceMapStyle | MapStyleVariant | StyleSpecification | string) {
    this._maptilerMap.setStyle(s);
  },

  setLanguage: function (l: LanguageInfo | string) {
    this._maptilerMap.setLanguage(l);
  },

  _roundPoint: (p: L.Point) => ({ x: Math.round(p.x), y: Math.round(p.y) }),

  _initContainer: function () {
    this._container = L.DomUtil.create("div", "leaflet-gl-layer");

    const size = this.getSize();
    const offset = this._map.getSize().multiplyBy(this.options.padding);
    this._container.style.width = `${size.x}px`;
    this._container.style.height = `${size.y}px`;

    const topLeft = (this._map as L.Map).containerPointToLayerPoint([0, 0]).subtract(offset);
    L.DomUtil.setPosition(this._container, this._roundPoint(topLeft));
  },

  _initMaptilerSDK: function () {
    const center = this._map.getCenter();
    const maxBounds = (() => {
      if (this.options.maxBounds) {
        return this.options.maxBounds;
      }

      // Maplibre is LngLat
      return [
        [Number.NEGATIVE_INFINITY, -90],
        [Number.POSITIVE_INFINITY, 90],
      ];
    })();

    const options = {
      maxBounds,
      ...this.options,
      projection: "mercator",
      container: this._container,
      center: [center.lng, center.lat],
      zoom: this._map.getZoom() - 1,
      attributionControl: false,
    };

    // if the geolocate MapTiiler SDK option was given, then the center should be removed
    if (this.options.geolocate) {
      options.center = undefined;
      options.zoom = undefined;
    }

    const maptilerMap = new MapSDK(options);
    this._maptilerMap = maptilerMap;

    this._maptilerMap.telemetry.registerModule(name, version);

    this._maptilerMap.once("load", () => {
      this.fire("ready");
    });

    this._maptilerMap.once("load", async () => {
      let tileJsonContent = { logo: null };

      try {
        // `style.sourceCaches` is no longer available in MapLibre v6, the style specification is read instead
        const possibleSources = Object.values(this._maptilerMap.getStyle().sources).filter(
          (s: unknown) =>
            s !== null &&
            typeof s === "object" &&
            "url" in s &&
            typeof s.url === "string" &&
            s.url.includes("tiles.json"),
        ) as { url: string }[];

        const styleUrl = new URL(possibleSources[0].url);

        if (!styleUrl.searchParams.has("key")) {
          styleUrl.searchParams.append("key", options.apiKey);
        }

        const tileJsonRes = await fetch(styleUrl.href);
        tileJsonContent = await tileJsonRes.json();
      } catch (e) {
        // No tiles.json found (should not happen on maintained styles)
      }

      // the layer may have been removed, or removed and added again, while tiles.json was loading
      if (this._maptilerMap !== maptilerMap) {
        return;
      }

      if (tileJsonContent.logo || options.maptilerLogo) {
        const logoURL = tileJsonContent.logo ?? "https://api.maptiler.com/resources/logo.svg";

        // Adding MapTiler logo + link
        const maptilerLink = document.createElement("a");
        maptilerLink.href = "https://www.maptiler.com";
        maptilerLink.style.setProperty("position", "absolute");
        maptilerLink.style.setProperty("left", "10px");
        maptilerLink.style.setProperty("bottom", "2px");
        maptilerLink.style.setProperty("z-index", "999");
        const maptilerLogo = document.createElement("img");
        maptilerLogo.src = logoURL;
        maptilerLogo.alt = "MapTiler logo";
        maptilerLogo.width = 100;
        maptilerLogo.height = 30;
        maptilerLink.appendChild(maptilerLogo);
        this._map.getContainer().appendChild(maptilerLink);
        this._maptilerLink = maptilerLink;
      }
    });

    // if the geolocate MapTiiler SDK option was given, then we need to propagate the actual center to Leaflet map
    if (this.options.geolocate) {
      this._maptilerMap.on("load", () => {
        this._map.setView(this._maptilerMap.getCenter(), this._maptilerMap.getZoom() + 1);
      });
    }

    // allow GL base map to pan beyond min/max latitudes
    this._transformGL();
    this._maptilerMap._actualCanvas = this._maptilerMap._canvas;

    // treat child <canvas> element like L.ImageOverlay
    const canvas = this._maptilerMap._actualCanvas;
    L.DomUtil.addClass(canvas, "leaflet-image-layer");
    L.DomUtil.addClass(canvas, "leaflet-zoom-animated");
    if (this.options.interactive) {
      L.DomUtil.addClass(canvas, "leaflet-interactive");
    }
    if (this.options.className) {
      L.DomUtil.addClass(canvas, this.options.className);
    }

    // Leaflet expects LatLng.
    // This must come after the MapTiler SDK map is created: when the view reaches beyond the bounds,
    // Leaflet pans right away, and the "move" event calls `_update`.
    this._map.setMaxBounds(
      L.latLngBounds(L.latLng(maxBounds[0][1], maxBounds[0][0]), L.latLng(maxBounds[1][1], maxBounds[1][0])),
    );

    // Helper: heatmap
    this.addHeatmap = (
      options: HeatmapLayerOptions,
    ): {
      heatmapLayerId: string;
      heatmapSourceId: string;
    } => {
      return helpers.addHeatmap(this._maptilerMap, options);
    };

    // Helper: polygon
    this.addPolygon = (
      options: PolygonLayerOptions,
    ): {
      polygonLayerId: string;
      polygonOutlineLayerId: string;
      polygonSourceId: string;
    } => {
      return helpers.addPolygon(this._maptilerMap, options);
    };

    // Helper: point
    this.addPoint = (
      options: PointLayerOptions,
    ): {
      pointLayerId: string;
      clusterLayerId: string;
      labelLayerId: string;
      pointSourceId: string;
    } => {
      return helpers.addPoint(this._maptilerMap, options);
    };

    // Helper: polyline
    this.addPolyline = (
      options: PolylineLayerOptions,
    ): Promise<{
      polylineLayerId: string;
      polylineOutlineLayerId: string;
      polylineSourceId: string;
    }> => {
      return helpers.addPolyline(this._maptilerMap, options);
    };

    // Helper: sceenshot
    this.takeScreenshot = (options?: {
      download?: boolean;
      filename?: string;
    }): Promise<Blob> => {
      return helpers.takeScreenshot(this._maptilerMap, options);
    };
  },

  _update: function () {
    // Leaflet's throttle can still run a queued update after the layer was removed
    if (!this._map || !this._maptilerMap) {
      return;
    }

    // update the offset so we can correct for it later when we zoom
    this._offset = this._map.containerPointToLayerPoint([0, 0]);

    if (this._zooming) {
      return;
    }

    const size = this.getSize();
    const offset = this._map.getSize().multiplyBy(this.options.padding);
    const topLeft = this._map.containerPointToLayerPoint([0, 0]).subtract(offset);

    L.DomUtil.setPosition(this._container, this._roundPoint(topLeft));

    this._transformGL();

    // `map.transform` is no longer public in MapLibre v6, the canvas has the size the map was last resized to
    const canvas = this._maptilerMap.getCanvas();
    if (canvas.clientWidth !== size.x || canvas.clientHeight !== size.y) {
      this._container.style.width = `${size.x}px`;
      this._container.style.height = `${size.y}px`;
      if (this._maptilerMap._resize !== null && this._maptilerMap._resize !== undefined) {
        this._maptilerMap._resize();
      } else {
        this._maptilerMap.resize();
      }
    } else {
      // older versions of mapbox-gl surfaced update publicly
      if (this._maptilerMap._update !== null && this._maptilerMap._update !== undefined) {
        this._maptilerMap._update();
      } else {
        this._maptilerMap.update();
      }
    }
  },

  _transformGL: function () {
    this._maptilerMap.setCenter(this._map.getCenter());
    this._maptilerMap.setZoom(this._map.getZoom() - 1);
  },

  // update the map constantly during a pinch zoom
  _pinchZoom: function () {
    this._maptilerMap.jumpTo({
      zoom: this._map.getZoom() - 1,
      center: this._map.getCenter(),
    });
  },

  // borrowed from L.ImageOverlay
  // https://github.com/Leaflet/Leaflet/blob/master/src/layer/ImageOverlay.js#L139-L144
  _animateZoom: function (e: L.ZoomAnimEvent) {
    const scale = this._map.getZoomScale(e.zoom);
    const padding = this._map.getSize().multiplyBy(this.options.padding * scale);
    const viewHalf = this.getSize()._divideBy(2);
    // corrections for padding (scaled), adapted from
    // https://github.com/Leaflet/Leaflet/blob/master/src/map/Map.js#L1490-L1508
    const topLeft = this._map
      .project(e.center, e.zoom)
      ._subtract(viewHalf)
      ._add(this._map._getMapPanePos().add(padding))
      ._round();
    const offset = this._map.project(this._map.getBounds().getNorthWest(), e.zoom)._subtract(topLeft);

    L.DomUtil.setTransform(this._maptilerMap.getCanvas(), offset.subtract(this._offset), scale);
  },

  _zoomStart: function () {
    this._zooming = true;
  },

  _zoomEnd: function () {
    const scale = this._map.getZoomScale(this._map.getZoom());

    L.DomUtil.setTransform(
      this._maptilerMap.getCanvas(),
      // https://github.com/mapbox/mapbox-gl-leaflet/pull/130
      new L.Point(0, 0),
      scale,
    );

    this._zooming = false;
    this._update();
  },

  _transitionEnd: function () {
    L.Util.requestAnimFrame(() => {
      // the layer may have been removed before this frame
      if (!this._map || !this._maptilerMap) {
        return;
      }

      const zoom = this._map.getZoom();
      const center = this._map.getCenter();
      const offset = this._map.latLngToContainerPoint(this._map.getBounds().getNorthWest());

      // reset the scale and offset
      L.DomUtil.setTransform(this._maptilerMap._actualCanvas, offset, 1);

      // enable panning once the gl map is ready again
      this._maptilerMap.once(
        "moveend",
        L.Util.bind(() => {
          this._zoomEnd();
        }, this),
      );

      // update the map position
      this._maptilerMap.jumpTo({
        center: center,
        zoom: zoom - 1,
      });
    }, this);
  },

  // @ts-ignore
  _resize: function (e) {
    this._transitionEnd(e);
  },
}) as {
  new (options: MaptilerLayerOptions): MaptilerLayerInterface;
} & Omit<typeof L.Layer, "prototype">;

/**
 * Factory function to instantiate a MaptilerLayer.
 * Does exactly the same as calling `new MaptilerLayer(options)`
 */
export function maptilerLayer(options: MaptilerLayerOptions) {
  return new MaptilerLayer(options);
}
