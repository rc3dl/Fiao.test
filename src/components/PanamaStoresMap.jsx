import React, { useEffect, useMemo, useRef, useState } from "react";
import { Layers3, MapPin, Minus, Plus, Search, Store, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import "./PanamaStoresMap.css";

const STYLE_URLS = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
const MAPLIBRE_KEY = "__fiao_maplibre_promise";
const mapWindow = /** @type {any} */ (window);
const CDN = {
  css: "https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css",
  js: "https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js",
};

// Ubicaciones ilustrativas en distintas provincias; no identifican sucursales reales.
const STORES = [
  { id: "pa-1", name: "Minisúper Ayacucho", type: "minisuper", area: "Panamá", coordinates: [-79.544739, 9.124134], code: "M", icon: "🛒" },
  { id: "pa-2", name: "Mini Super Qing", type: "minisuper", area: "Panamá", coordinates: [-79.545288, 9.127001], code: "M", icon: "🛒" },
  { id: "pa-3", name: "Mini Super", type: "minisuper", area: "Panamá Oeste", coordinates: [-79.84314, 8.84248], code: "M", icon: "🛒" },
  { id: "pa-4", name: "Mini Super Xie", type: "minisuper", area: "Colón", coordinates: [-79.90059, 9.35482], code: "M", icon: "🛒" },
  { id: "pa-5", name: "Mini Super Famoso", type: "minisuper", area: "Colón", coordinates: [-79.90217, 9.35842], code: "M", icon: "🛒" },
  { id: "pa-6", name: "Mini Super Pacífico", type: "minisuper", area: "Colón", coordinates: [-79.89916, 9.35647], code: "M", icon: "🛒" },
  { id: "pa-7", name: "Mini Super El Superior", type: "minisuper", area: "Coclé", coordinates: [-80.35274, 8.51381], code: "M", icon: "🛒" },
  { id: "pa-8", name: "Mini Super Chigoré", type: "minisuper", area: "Coclé", coordinates: [-80.34568, 8.52907], code: "M", icon: "🛒" },
  { id: "pa-9", name: "Mini Super Buena Ventura", type: "minisuper", area: "Coclé", coordinates: [-80.36171, 8.51034], code: "M", icon: "🛒" },
  { id: "pa-10", name: "Mini Super La Estrella", type: "minisuper", area: "Bocas del Toro", coordinates: [-82.24067, 9.33932], code: "M", icon: "🛒" },
  { id: "pa-11", name: "Mini Super Manzanilla", type: "minisuper", area: "Bocas del Toro", coordinates: [-82.2401, 9.33944], code: "M", icon: "🛒" },
  { id: "pa-12", name: "Mini Super Santiago", type: "minisuper", area: "Veraguas", coordinates: [-80.97678, 8.10446], code: "M", icon: "🛒" },
  { id: "pa-13", name: "Mini Super Catival", type: "minisuper", area: "Veraguas", coordinates: [-80.98895, 7.64754], code: "M", icon: "🛒" },
  { id: "pa-14", name: "Mini Super Santa Rosa", type: "minisuper", area: "Herrera", coordinates: [-80.46446, 7.9702], code: "M", icon: "🛒" },
  { id: "pa-15", name: "Mini Super Venao", type: "minisuper", area: "Los Santos", coordinates: [-80.1896, 7.4329], code: "M", icon: "🛒" },
  { id: "pa-16", name: "Mini Super Yaneth", type: "minisuper", area: "Chiriquí", coordinates: [-82.3207, 8.39843], code: "M", icon: "🛒" },
  { id: "pa-17", name: "Mini Super San Lorenzo", type: "minisuper", area: "Chiriquí", coordinates: [-82.10454, 8.3096], code: "M", icon: "🛒" },
  { id: "pa-18", name: "Ventas Metetí", type: "abarroteria", area: "Darién", coordinates: [-77.97245, 8.50037], code: "A", icon: "🏪" },
  { id: "pa-19", name: "Ventas Gaby", type: "abarroteria", area: "Darién", coordinates: [-77.97341, 8.50009], code: "A", icon: "🏪" },
  { id: "pa-20", name: "Súper Mercado Jaime", type: "supermercado", area: "Darién", coordinates: [-77.981, 8.4977], code: "S", icon: "🏬" }
];

const TYPES = [
  { id: "abarroteria", es: "Abarroterías", en: "Grocery stores" },
  { id: "minisuper", es: "Mini súper", en: "Mini markets" },
  { id: "supermercado", es: "Supermercados", en: "Supermarkets" },
  { id: "farmacia", es: "Farmacias", en: "Pharmacies" },
  { id: "panaderia", es: "Panaderías", en: "Bakeries" },
  { id: "ferreteria", es: "Ferreterías", en: "Hardware stores" },
  { id: "ropa", es: "Ropa", en: "Clothing" },
  { id: "bazar", es: "Bazar", en: "Variety stores" },
];

function loadMapLibre() {
  if (mapWindow.maplibregl) return Promise.resolve(mapWindow.maplibregl);
  if (window[MAPLIBRE_KEY]) return window[MAPLIBRE_KEY];

  const loadStylesheet = () => new Promise((resolve, reject) => {
    let link = /** @type {HTMLLinkElement | null} */ (document.querySelector('link[data-fiao-maplibre]'));
    if (link?.sheet) return resolve();
    const isNew = !link;
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = CDN.css;
      link.dataset.fiaoMaplibre = "true";
      link.crossOrigin = "anonymous";
    }
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", () => {
      link.remove();
      reject(new Error("No se pudo cargar el CSS de MapLibre"));
    }, { once: true });
    if (isNew) document.head.appendChild(link);
  });

  const loadScript = () => new Promise((resolve, reject) => {
    if (mapWindow.maplibregl) return resolve();
    let script = /** @type {HTMLScriptElement | null} */ (document.querySelector('script[data-fiao-maplibre]'));
    if (script?.dataset.fiaoMaplibreLoaded === "true") {
      return reject(new Error("MapLibre no se inicializó correctamente"));
    }
    const isNew = !script;
    if (!script) {
      script = document.createElement("script");
      script.src = CDN.js;
      script.async = true;
      script.dataset.fiaoMaplibre = "true";
      script.crossOrigin = "anonymous";
    }
    script.addEventListener("load", () => {
      script.dataset.fiaoMaplibreLoaded = "true";
      if (mapWindow.maplibregl) resolve();
      else reject(new Error("El archivo de MapLibre cargó sin exponer su API"));
    }, { once: true });
    script.addEventListener("error", () => {
      script.remove();
      reject(new Error("No se pudo cargar MapLibre"));
    }, { once: true });
    if (isNew) document.head.appendChild(script);
  });

  const pending = Promise.all([loadStylesheet(), loadScript()]).then(() => {
    if (!mapWindow.maplibregl) throw new Error("MapLibre no está disponible");
    return mapWindow.maplibregl;
  });
  window[MAPLIBRE_KEY] = pending;
  pending.catch(() => {
    if (window[MAPLIBRE_KEY] === pending) delete window[MAPLIBRE_KEY];
  });
  return pending;
}
function geoJson(items) {
  return {
    type: "FeatureCollection",
    features: items.map((item) => ({
      type: "Feature",
      properties: { id: item.id, code: item.code },
      geometry: { type: "Point", coordinates: item.coordinates },
    })),
  };
}

function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function PanamaStoresMapContent() {
  const { language } = useLanguage();
  const es = language === "es";
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const filteredRef = useRef(STORES);
  const selectedRef = useRef(null);
  const selectedBuildingRef = useRef(null);
  const mode3dRef = useRef(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [selected, setSelected] = useState(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mode3d, setMode3d] = useState(true);

  const filtered = useMemo(() => {
    const term = normalize(search.trim());
    return STORES.filter((item) => {
      if (type !== "all" && item.type !== type) return false;
      return !term || normalize(item.name + " " + item.area + " " + item.type).includes(term);
    });
  }, [search, type]);

  filteredRef.current = filtered;
  selectedRef.current = selected;
  mode3dRef.current = mode3d;

  const showAll = (animate = true) => {
    const map = mapRef.current;
    if (!map || !map.loaded() || !filteredRef.current.length || !mapWindow.maplibregl) return;
    const bounds = new mapWindow.maplibregl.LngLatBounds();
    filteredRef.current.forEach((item) => bounds.extend(item.coordinates));
    map.fitBounds(bounds, {
      padding: window.innerWidth < 720 ? 42 : 72,
      maxZoom: 5.7,
      duration: animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 800 : 0,
    });
  };

  const selectStore = (item) => {
    setSelected(item);
    const map = mapRef.current;
    if (!map?.loaded()) return;

    selectedBuildingRef.current = null;
    ["fiao-building-selected-glow", "fiao-building-selected-core"].forEach((layer) => {
      if (map.getLayer(layer)) map.setFilter(layer, ["==", ["id"], -1]);
    });

    map.flyTo({
      center: item.coordinates,
      zoom: 16.2,
      pitch: mode3dRef.current ? 52 : 0,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900,
    });

    map.once("moveend", () => {
      if (selectedRef.current?.id !== item.id || !map.getLayer("fiao-buildings-3d")) return;
      if (!mode3dRef.current) return;

      const point = map.project(item.coordinates);
      const exact = map.queryRenderedFeatures(point, { layers: ["fiao-buildings-3d"] });
      const nearby = exact.length ? exact : map.queryRenderedFeatures([
        [point.x - 18, point.y - 18],
        [point.x + 18, point.y + 18],
      ], { layers: ["fiao-buildings-3d"] });

      const building = nearby
        .filter((feature) => feature.id !== undefined && feature.id !== null)
        .sort((a, b) => {
          const center = (feature) => {
            const coordinates = feature.geometry?.type === "Polygon"
              ? feature.geometry.coordinates?.[0]
              : feature.geometry?.type === "MultiPolygon"
                ? feature.geometry.coordinates?.[0]?.[0]
                : [];
            if (!coordinates?.length) return Number.POSITIVE_INFINITY;
            const avg = coordinates.reduce((sum, coordinate) => ({
              x: sum.x + map.project(coordinate).x / coordinates.length,
              y: sum.y + map.project(coordinate).y / coordinates.length,
            }), { x: 0, y: 0 });
            return Math.hypot(avg.x - point.x, avg.y - point.y);
          };
          return center(a) - center(b);
        })[0];

      if (!building) return;
      selectedBuildingRef.current = building.id;
      const filter = ["==", ["id"], building.id];
      ["fiao-building-selected-glow", "fiao-building-selected-core"].forEach((layer) => {
        if (map.getLayer(layer)) map.setFilter(layer, filter);
      });
    });
  };

  const chooseStore = (item) => selectStore(item);

  useEffect(() => {
    let cancelled = false;
    let map;
    let observer;
    let loaded = false;
    let layerEventsAttached = false;
    let currentDark = document.documentElement.classList.contains("dark");

    loadMapLibre().then((maplibregl) => {
      if (cancelled || !mapElement.current) return;
      map = new maplibregl.Map({
        container: mapElement.current,
        style: currentDark ? STYLE_URLS.dark : STYLE_URLS.light,
        center: [-80.3, 8.55],
        zoom: 5.2,
        pitch: mode3dRef.current ? 35 : 0,
        maxPitch: 62,
        minZoom: 4.5,
        attributionControl: true,
      });
      mapRef.current = map;

      const addLayers = () => {
        try {
          if (!map.isStyleLoaded()) return false;
        const style = map.getStyle();
        const firstSymbol = (style.layers.find((layer) => layer.type === "symbol") || {}).id;

        if (style.sources.openmaptiles && !map.getLayer("fiao-buildings-3d")) {
          try {
            map.addLayer({
              id: "fiao-buildings-3d",
              type: "fill-extrusion",
              source: "openmaptiles",
              "source-layer": "building",
              minzoom: 13.2,
              filter: ["!", ["has", "hide_3d"]],
              paint: {
                "fill-extrusion-color": currentDark ? "#3A302B" : "#E8DED2",
                "fill-extrusion-height": ["coalesce", ["get", "render_height"], 7],
                "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
                "fill-extrusion-opacity": 0.82,
              },
            }, firstSymbol);
          } catch {
            // El mapa sigue funcionando si el proveedor cambia la fuente de edificios.
          }
        }
        if (style.sources.openmaptiles && map.getLayer("fiao-buildings-3d") && !map.getLayer("fiao-building-selected-glow")) {
          const selectedBuildingFilter = ["==", ["id"], selectedBuildingRef.current ?? -1];
          map.addLayer({
            id: "fiao-building-selected-glow",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: 13.2,
            filter: selectedBuildingFilter,
            paint: {
              "fill-extrusion-color": "#FFD600",
              "fill-extrusion-height": ["+", ["coalesce", ["get", "render_height"], 7], 1.5],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.38,
            },
          }, firstSymbol);
          map.addLayer({
            id: "fiao-building-selected-core",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: 13.2,
            filter: selectedBuildingFilter,
            paint: {
              "fill-extrusion-color": "#FFEA00",
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 7],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.88,
            },
          }, firstSymbol);
        }

        if (!map.getSource("fiao-stores")) {
          map.addSource("fiao-stores", {
            type: "geojson",
            data: geoJson(filteredRef.current),
            cluster: true,
            clusterRadius: 42,
            clusterMaxZoom: 12,
          });
        }
        if (!map.getLayer("fiao-store-clusters")) {
          map.addLayer({
            id: "fiao-store-clusters",
            type: "circle",
            source: "fiao-stores",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#F9D103",
              "circle-radius": ["step", ["get", "point_count"], 17, 5, 21, 10, 25],
              "circle-stroke-color": "#B91C1C",
              "circle-stroke-width": 3,
            },
          });
          map.addLayer({
            id: "fiao-store-cluster-count",
            type: "symbol",
            source: "fiao-stores",
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 13,
              "text-font": ["Noto Sans Bold"],
              "text-allow-overlap": true,
            },
            paint: { "text-color": "#2D2926" },
          });
        }
        if (!map.getLayer("fiao-store-points")) {
          map.addLayer({
            id: "fiao-store-points",
            type: "circle",
            source: "fiao-stores",
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-radius": 15,
              "circle-color": "#B91C1C",
              "circle-stroke-color": "#FFFFFF",
              "circle-stroke-width": 2.5,
            },
          });
          map.addLayer({
            id: "fiao-store-point-code",
            type: "symbol",
            source: "fiao-stores",
            filter: ["!", ["has", "point_count"]],
            layout: {
              "text-field": ["get", "code"],
              "text-size": 12,
              "text-font": ["Noto Sans Bold"],
              "text-allow-overlap": true,
              "text-ignore-placement": true,
            },
            paint: { "text-color": "#FFFFFF" },
          });
        }
        if (map.getLayer("fiao-buildings-3d")) {
          map.setLayoutProperty("fiao-buildings-3d", "visibility", mode3dRef.current ? "visible" : "none");
        }

        // Los eventos asociados a capas se registran después de que existan.
        if (!layerEventsAttached) {
          layerEventsAttached = true;
          map.on("click", "fiao-store-clusters", (event) => {
            const feature = event.features?.[0];
            if (!feature) return;
            map.getSource("fiao-stores")?.getClusterExpansionZoom(feature.properties.cluster_id, (error, zoom) => {
              if (!error && Number.isFinite(zoom)) {
                map.easeTo({ center: feature.geometry.coordinates, zoom: zoom + 0.2, duration: 600 });
              }
            });
          });
          const selectFromFeature = (event) => {
            const id = event.features?.[0]?.properties?.id;
            const item = STORES.find((store) => store.id === id);
            if (item) selectStore(item);
          };
          map.on("click", "fiao-store-points", selectFromFeature);
          map.on("click", "fiao-store-point-code", selectFromFeature);
          ["fiao-store-clusters", "fiao-store-points", "fiao-store-point-code"].forEach((layer) => {
            map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
            map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; });
          });
        }
          return true;
        } catch {
          if (!cancelled) setFailed(true);
          return false;
        }
      };

      map.on("style.load", () => {
        const layersReady = addLayers();
        if (loaded) {
          setReady(layersReady);
          setFailed(!layersReady);
        }
      });
      map.on("load", () => {
        loaded = true;
        if (cancelled) return;
        const layersReady = addLayers();
        setReady(layersReady);
        setFailed(!layersReady);
        const bounds = new maplibregl.LngLatBounds();
        STORES.forEach((item) => bounds.extend(item.coordinates));
        map.fitBounds(bounds, { padding: window.innerWidth < 720 ? 36 : 65, maxZoom: 5.7, duration: 0 });
      });

      map.on("error", (event) => {
        if (!loaded && event?.error) setFailed(true);
      });

      observer = new MutationObserver(() => {
        if (!map) return;
        const dark = document.documentElement.classList.contains("dark");
        if (dark !== currentDark) {
          currentDark = dark;
          try {
            map.setStyle(dark ? STYLE_URLS.dark : STYLE_URLS.light);
          } catch {
            if (!cancelled) setFailed(true);
          }
        }
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }).catch(() => {
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const source = mapRef.current?.getSource("fiao-stores");
    source?.setData(geoJson(filtered));
    if (!selected) {
      selectedBuildingRef.current = null;
      ["fiao-building-selected-glow", "fiao-building-selected-core"].forEach((layer) => {
        if (mapRef.current?.getLayer(layer)) mapRef.current.setFilter(layer, ["==", ["id"], -1]);
      });
    }
    if (selected && !filtered.some((item) => item.id === selected.id)) setSelected(null);
  }, [filtered, selected]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.loaded()) return;
    const buildings = map.getLayer("fiao-buildings-3d");
    if (buildings) map.setLayoutProperty("fiao-buildings-3d", "visibility", mode3d ? "visible" : "none");
    map.easeTo({ pitch: mode3d ? 35 : 0, duration: 350 });
  }, [mode3d]);

  const typeName = (id) => {
    const item = TYPES.find((entry) => entry.id === id);
    return item ? (es ? item.es : item.en) : id;
  };

  return (
    <section className="fiao-panama-map" aria-labelledby="fiao-panama-map-title">
      <div className="fiao-panama-map-heading">
        <div>
          <span className="fiao-panama-map-eyebrow">{es ? "COMERCIOS DE PANAMÁ" : "PANAMANIAN BUSINESSES"}</span>
          <h2 id="fiao-panama-map-title">{es ? "El corazón de cada comunidad es su comercio." : "Every community has a local business at its heart."}</h2>
          <p>{es ? "Explora distintos tipos de tiendas en varias zonas del país." : "Explore different types of shops across the country."}</p>
        </div>
        <span className="fiao-panama-map-demo"><i />{es ? "Vista de demostración" : "Demo preview"}</span>
      </div>

      <div className="fiao-panama-map-layout">
        <div className="fiao-panama-map-frame">
          <div className="fiao-panama-map-toolbar">
            <strong><MapPin size={16} />{es ? "Panamá" : "Panama"}</strong>
            <div>
              <button type="button" onClick={() => mapRef.current?.zoomIn({ duration: 250 })} aria-label={es ? "Acercar" : "Zoom in"}><Plus size={16} /></button>
              <button type="button" onClick={() => mapRef.current?.zoomOut({ duration: 250 })} aria-label={es ? "Alejar" : "Zoom out"}><Minus size={16} /></button>
              <button type="button" className={mode3d ? "is-active" : ""} onClick={() => setMode3d((value) => !value)} aria-pressed={mode3d}><Layers3 size={15} />{mode3d ? "3D" : "2D"}</button>
              <button type="button" onClick={() => showAll()} aria-label={es ? "Ver todos" : "Show all"}><MapPin size={16} /></button>
            </div>
          </div>
          <div className="fiao-panama-map-canvas" ref={mapElement} aria-label={es ? "Mapa interactivo de comercios de ejemplo en Panamá" : "Interactive map of sample shops in Panama"}>
            {!ready && !failed && <div className="fiao-panama-map-loading">{es ? "Cargando mapa…" : "Loading map…"}</div>}
            {failed && !ready && <div className="fiao-panama-map-loading">{es ? "No se pudo cargar el mapa. Puedes explorar la lista de comercios." : "The map could not load. You can still browse the shop list."}</div>}
          </div>
          <div className="fiao-panama-map-credit">{es ? "Puntos ilustrativos" : "Illustrative points"} · OpenFreeMap / OpenStreetMap</div>
        </div>

        <aside className="fiao-panama-map-list">
          <div className="fiao-panama-map-list-heading">
            <div><span>{es ? "EXPLORA" : "EXPLORE"}</span><h3>{es ? "Tiendas y comercios" : "Shops and businesses"}</h3></div>
            <b>{filtered.length}</b>
          </div>
          <label className="fiao-panama-map-search">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={es ? "Buscar tienda o zona…" : "Search shop or area…"} />
            {search && <button type="button" onClick={() => setSearch("")} aria-label={es ? "Limpiar búsqueda" : "Clear search"}><X size={14} /></button>}
          </label>
          <div className="fiao-panama-map-filters">
            <button type="button" className={type === "all" ? "is-active" : ""} onClick={() => setType("all")}>{es ? "Todos" : "All"}</button>
            {TYPES.map((item) => <button type="button" key={item.id} className={type === item.id ? "is-active" : ""} onClick={() => setType(item.id)}>{es ? item.es : item.en}</button>)}
          </div>
          <div className="fiao-panama-map-results" aria-live="polite">
            {filtered.length ? filtered.map((item) => (
              <button type="button" key={item.id} className={"fiao-panama-map-row " + (selected?.id === item.id ? "is-selected" : "")} onClick={() => chooseStore(item)}>
                <span className="fiao-panama-map-row-icon" aria-hidden="true">{item.icon}</span>
                <span><strong>{item.name}</strong><small>{item.area}</small><em>{typeName(item.type)}</em></span>
                <MapPin size={16} />
              </button>
            )) : <p className="fiao-panama-map-empty">{es ? "No hay tiendas que coincidan con la búsqueda." : "No shops match your search."}</p>}
          </div>
          <div className="fiao-panama-map-selected">
            {selected ? (
              <>
                <span className="fiao-panama-map-selected-icon">{selected.icon}</span>
                <span><strong>{selected.name}</strong><small>{selected.area}</small><em>{es ? "Ubicación ilustrativa, no verificada." : "Illustrative, unverified location."}</em></span>
                <button type="button" onClick={() => setSelected(null)} aria-label={es ? "Cerrar selección" : "Clear selection"}><X size={16} /></button>
              </>
            ) : <><Store size={18} /><span>{es ? "Selecciona una tienda del mapa o de la lista." : "Select a shop on the map or in the list."}</span></>}
          </div>
        </aside>
      </div>
      <p className="fiao-panama-map-note">{es ? "Los nombres y puntos son de demostración; no representan negocios ni sucursales verificados. El mapa muestra cómo FIA'O podría organizar un directorio de comercios panameños." : "Names and pins are illustrative; they do not represent verified businesses or branches. The map previews how FIA'O could organize a directory of Panamanian shops."}</p>
    </section>
  );
}


class PanamaMapErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("FIA'O: el mapa no pudo mostrarse.", error);
  }

  render() {
    if (this.state.hasError) {
      const isEnglish = document.documentElement.lang === "en";
      return (
        <div className="fiao-panama-map-boundary-fallback" role="status">
          {isEnglish
            ? "The map could not be displayed. The rest of FIA'O is still available."
            : "No se pudo mostrar el mapa. El resto de FIA'O sigue disponible."}
        </div>
      );
    }
    return this.props.children;
  }
}

export default function PanamaStoresMap() {
  return (
    <PanamaMapErrorBoundary>
      <PanamaStoresMapContent />
    </PanamaMapErrorBoundary>
  );
}
