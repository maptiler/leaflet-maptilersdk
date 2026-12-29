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
  type MapOptions,
  Map as MapSDK,
  helpers,
} from "@maptiler/sdk";
import { name, version } from "../package.json";
export { Language, MapStyle } from "@maptiler/sdk";

/**
 * Options to create a MaptilerLayer
 */
export type MaptilerLayerOptions = L.LayerOptions & {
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

  /**
   * Show the MapTiler logo even if the style does not require it.
   * Default: `false`
   */
  maptilerLogo?: boolean;
};

/**
 * Options read by the layer itself, on top of the public ones
 */
type MaptilerLayerInternalOptions = MaptilerLayerOptions & {
  updateInterval: number;
  padding: number;
  interactive: boolean;
  className?: string;
  // MapLibre order: [[west, south], [east, north]]
  maxBounds?: [[number, number], [number, number]];
};

/**
 * MapTiler SDK (MapLibre) internals that are not part of the public typings
 */
type MapSDKInternals = {
  _resize?: () => void;
  _update?: () => void;
  update?: () => void;
};

/**
 * A Maptiler Layer for Leaflet consists in adding a MapTiler SDK Map
 * inside of Leaflet as a custom layer.
 */
export class MaptilerLayer extends L.Layer<MaptilerLayerInternalOptions> {
  static defaultOptions = {
    updateInterval: 32,
    // How much to extend the overlay view (relative to map size)
    // e.g. 0.1 would be 10% of map view in each direction
    padding: 0.1,
    // whether or not to register the mouse and keyboard
    // events on the maptiler sdk overlay
    interactive: false,
    // set the tilepane as the default pane to draw gl tiles
    pane: "tilePane",
  };

  private declare _container: HTMLDivElement;
  private declare _offset: L.Point;
  private _maptilerMap: MapSDK | null = null;
  private _maptilerLink: HTMLAnchorElement | null = null;
  private _zooming = false;
  private _throttledUpdate: () => void;

  constructor(options: MaptilerLayerOptions) {
    super();
    L.Util.setOptions(this, options);

    // setup throttling the update event when panning
    this._throttledUpdate = L.Util.throttle(this._update, this.options.updateInterval, this);
  }

  onAdd(map: L.Map) {
    if (!this._container) {
      this._initContainer();
    }

    const paneName = this.getPaneName();
    map.getPane(paneName)?.appendChild(this._container);

    this._initMaptilerSDK();

    this._offset = this._map.containerPointToLayerPoint([0, 0]);

    // work around https://github.com/mapbox/mapbox-gl-leaflet/issues/47
    if (map.options.zoomAnimation) {
      L.DomEvent.on(map._proxy, "transitionend", this._transitionEnd, this);
    }

    // Adding MapTiler attribution
    map.attributionControl?.addAttribution(
      '<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>',
    );
  }

  onRemove(map: L.Map) {
    if (this._map._proxy && this._map.options.zoomAnimation) {
      L.DomEvent.off(this._map._proxy, "transitionend", this._transitionEnd, this);
    }
    const paneName = this.getPaneName();
    map.getPane(paneName)?.removeChild(this._container);

    this._maptilerLink?.remove();
    this._maptilerLink = null;

    this._maptilerMap?.remove();
    this._maptilerMap = null;
  }

  getEvents() {
    return {
      move: this._throttledUpdate, // sensibly throttle updating while panning
      zoomanim: this._animateZoom, // applys the zoom animation to the <canvas>
      zoom: this._pinchZoom, // animate every zoom event for smoother pinch-zooming
      zoomstart: this._zoomStart, // flag starting a zoom to disable panning
      zoomend: this._zoomEnd,
      resize: this._resize,
    };
  }

  /**
   * Get the Maptiler Map instance out of the layer.
   * This can be convenient to add further events and logic.
   */
  getMaptilerSDKMap(): MapSDK {
    return this._maptilerMap as MapSDK;
  }

  /**
   * Get the HTML Canvas element where the MapTiler Map is
   * instantiated.
   */
  getCanvas(): HTMLCanvasElement {
    return (this._maptilerMap as MapSDK).getCanvas();
  }

  getSize(): L.Point {
    return this._map.getSize().multiplyBy(1 + this.options.padding * 2);
  }

  getBounds(): L.LatLngBounds {
    const halfSize = this.getSize().multiplyBy(0.5);
    const center = this._map.latLngToContainerPoint(this._map.getCenter());
    return new L.LatLngBounds(
      this._map.containerPointToLatLng(center.subtract(halfSize)),
      this._map.containerPointToLatLng(center.add(halfSize)),
    );
  }

  getContainer(): HTMLDivElement {
    return this._container;
  }

  // returns the pane name set in options if it is a valid pane, defaults to tilePane
  getPaneName(): string {
    return this._map.getPane(this.options.pane) ? this.options.pane : "tilePane";
  }

  /**
   * Set the style of the internal MapTiler Map instance.
   * The style can be one of the built-in list (as in `MaptilerStyle`)
   * or a raw URL.
   */
  setStyle(s: null | ReferenceMapStyle | MapStyleVariant | StyleSpecification | string) {
    (this._maptilerMap as MapSDK).setStyle(s);
  }

  /**
   * Set the language of the map from the built-in list of
   * supported languages (see `Language`)
   */
  setLanguage(l: LanguageInfo | string) {
    (this._maptilerMap as MapSDK).setLanguage(l);
  }

  /**
   * Add a heatmap layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addHeatmap(options: HeatmapLayerOptions): {
    heatmapLayerId: string;
    heatmapSourceId: string;
  } {
    return helpers.addHeatmap(this._maptilerMap as MapSDK, options);
  }

  /**
   * Add a polygon layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addPolygon(options: PolygonLayerOptions): {
    polygonLayerId: string;
    polygonOutlineLayerId: string;
    polygonSourceId: string;
  } {
    return helpers.addPolygon(this._maptilerMap as MapSDK, options);
  }

  /**
   * Add a point layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addPoint(options: PointLayerOptions): {
    pointLayerId: string;
    clusterLayerId: string;
    labelLayerId: string;
    pointSourceId: string;
  } {
    return helpers.addPoint(this._maptilerMap as MapSDK, options);
  }

  /**
   * Add a polyline layer from a geoJSON datasource or a
   * dataset hosted on MapTiler Cloud account.
   * Read more about helpers at
   * https://github.com/maptiler/maptiler-sdk-js#vector-layer-helpers
   */
  addPolyline(options: PolylineLayerOptions): Promise<{
    polylineLayerId: string;
    polylineOutlineLayerId: string;
    polylineSourceId: string;
  }> {
    return helpers.addPolyline(this._maptilerMap as MapSDK, options);
  }

  /**
   * Take a screenshot of the displayed map.
   * Read more about this feature at
   * https://github.com/maptiler/maptiler-sdk-js#take-screenshots-programmatically
   */
  takeScreenshot(options?: { download?: boolean; filename?: string }): Promise<Blob> {
    return helpers.takeScreenshot(this._maptilerMap as MapSDK, options);
  }

  private _initContainer() {
    this._container = L.DomUtil.create("div", "leaflet-gl-layer");

    const size = this.getSize();
    const offset = this._map.getSize().multiplyBy(this.options.padding);
    this._container.style.width = `${size.x}px`;
    this._container.style.height = `${size.y}px`;

    const topLeft = this._map.containerPointToLayerPoint([0, 0]).subtract(offset);
    L.DomUtil.setPosition(this._container, topLeft.round());
  }

  private _initMaptilerSDK() {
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

    const options: MapOptions = {
      maxBounds: maxBounds as [[number, number], [number, number]],
      ...this.options,
      projection: "mercator",
      container: this._container,
      center: [center.lng, center.lat],
      zoom: this._map.getZoom() - 1,
      // the SDK ignores `attributionControl: false`, Leaflet shows the attribution instead
      forceNoAttributionControl: true,
    };

    // if the geolocate MapTiiler SDK option was given, then the center should be removed
    if (this.options.geolocate) {
      options.center = undefined;
      options.zoom = undefined;
    }

    const maptilerMap = new MapSDK(options);
    this._maptilerMap = maptilerMap;

    maptilerMap.telemetry.registerModule(name, version);

    maptilerMap.once("load", () => {
      this.fire("ready");
    });

    maptilerMap.once("load", async () => {
      let tileJsonContent: { logo?: string | null } = { logo: null };

      try {
        // `style.sourceCaches` is no longer available in MapLibre v6, the style specification is read instead
        const tileJsonUrl = Object.values(maptilerMap.getStyle().sources)
          .map((s) => ("url" in s && typeof s.url === "string" ? s.url : undefined))
          .find((url) => url?.includes("tiles.json"));

        if (tileJsonUrl) {
          const styleUrl = new URL(tileJsonUrl);

          if (!styleUrl.searchParams.has("key")) {
            styleUrl.searchParams.append("key", options.apiKey as string);
          }

          const tileJsonRes = await fetch(styleUrl.href);
          tileJsonContent = await tileJsonRes.json();
        }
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
      maptilerMap.on("load", () => {
        this._map.setView(maptilerMap.getCenter(), maptilerMap.getZoom() + 1);
      });
    }

    // allow GL base map to pan beyond min/max latitudes
    this._transformGL();

    // treat child <canvas> element like ImageOverlay
    const canvas = maptilerMap.getCanvas();
    canvas.classList.add("leaflet-image-layer", "leaflet-zoom-animated");
    if (this.options.interactive) {
      canvas.classList.add("leaflet-interactive");
    }
    if (this.options.className) {
      canvas.classList.add(this.options.className);
    }

    // Leaflet expects LatLng.
    // This must come after the MapTiler SDK map is created: when the view reaches beyond the bounds,
    // Leaflet pans right away, and the "move" event calls `_update`.
    this._map.setMaxBounds(
      new L.LatLngBounds(
        new L.LatLng(maxBounds[0][1], maxBounds[0][0]),
        new L.LatLng(maxBounds[1][1], maxBounds[1][0]),
      ),
    );
  }

  private _update() {
    const maptilerMap = this._maptilerMap;
    // Leaflet's throttle can still run a queued update after the layer was removed
    if (!this._map || !maptilerMap) {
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

    L.DomUtil.setPosition(this._container, topLeft.round());

    this._transformGL();

    const internals = maptilerMap as unknown as MapSDKInternals;
    // `map.transform` is no longer public in MapLibre v6, the canvas has the size the map was last resized to
    const canvas = maptilerMap.getCanvas();
    if (canvas.clientWidth !== size.x || canvas.clientHeight !== size.y) {
      this._container.style.width = `${size.x}px`;
      this._container.style.height = `${size.y}px`;
      if (internals._resize !== null && internals._resize !== undefined) {
        internals._resize();
      } else {
        maptilerMap.resize();
      }
    } else {
      // older versions of mapbox-gl surfaced update publicly
      if (internals._update !== null && internals._update !== undefined) {
        internals._update();
      } else {
        internals.update?.();
      }
    }
  }

  private _transformGL() {
    const maptilerMap = this._maptilerMap as MapSDK;
    maptilerMap.setCenter(this._map.getCenter());
    maptilerMap.setZoom(this._map.getZoom() - 1);
  }

  // update the map constantly during a pinch zoom
  private _pinchZoom() {
    (this._maptilerMap as MapSDK).jumpTo({
      zoom: this._map.getZoom() - 1,
      center: this._map.getCenter(),
    });
  }

  // borrowed from ImageOverlay
  // https://github.com/Leaflet/Leaflet/blob/v1.9.4/src/layer/ImageOverlay.js#L139-L144
  private _animateZoom(e: L.ZoomAnimEvent) {
    const scale = this._map.getZoomScale(e.zoom);
    const padding = this._map.getSize().multiplyBy(this.options.padding * scale);
    const viewHalf = this.getSize()._divideBy(2);
    // corrections for padding (scaled), adapted from
    // https://github.com/Leaflet/Leaflet/blob/v1.9.4/src/map/Map.js#L1490-L1508
    const topLeft = this._map
      .project(e.center, e.zoom)
      ._subtract(viewHalf)
      ._add(this._map._getMapPanePos().add(padding))
      ._round();
    const offset = this._map.project(this._map.getBounds().getNorthWest(), e.zoom)._subtract(topLeft);

    L.DomUtil.setTransform((this._maptilerMap as MapSDK).getCanvas(), offset.subtract(this._offset), scale);
  }

  private _zoomStart() {
    this._zooming = true;
  }

  private _zoomEnd() {
    const maptilerMap = this._maptilerMap;
    // can be called from the transitionend frame after the layer was removed
    if (!maptilerMap) {
      return;
    }

    const scale = this._map.getZoomScale(this._map.getZoom());

    L.DomUtil.setTransform(
      maptilerMap.getCanvas(),
      // https://github.com/mapbox/mapbox-gl-leaflet/pull/130
      new L.Point(0, 0),
      scale,
    );

    this._zooming = false;
    this._update();
  }

  private _transitionEnd() {
    requestAnimationFrame(() => {
      const maptilerMap = this._maptilerMap;
      // the layer may have been removed before this frame
      if (!this._map || !maptilerMap) {
        return;
      }

      const zoom = this._map.getZoom();
      const center = this._map.getCenter();
      const offset = this._map.latLngToContainerPoint(this._map.getBounds().getNorthWest());

      // reset the scale and offset
      L.DomUtil.setTransform(maptilerMap.getCanvas(), offset, 1);

      // enable panning once the gl map is ready again
      maptilerMap.once("moveend", () => {
        this._zoomEnd();
      });

      // update the map position
      maptilerMap.jumpTo({
        center: center,
        zoom: zoom - 1,
      });
    });
  }

  private _resize() {
    this._transitionEnd();
  }
}

/**
 * Factory function to instantiate a MaptilerLayer.
 * Does exactly the same as calling `new MaptilerLayer(options)`
 */
export function maptilerLayer(options: MaptilerLayerOptions) {
  return new MaptilerLayer(options);
}
