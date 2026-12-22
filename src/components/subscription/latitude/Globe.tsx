import React, { useEffect, useRef, useState } from 'react';
import ThreeGlobe from 'three-globe';
import {
  AmbientLight,
  Color,
  DirectionalLight,
  MeshPhongMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Continent } from './types';
import { CONTINENT_CENTRES, GeoPoint } from './latitudeData';

/**
 * 3D globe adapted from Aceternity's GitHub Globe (three-globe hex countries, arcs and rings),
 * restyled in Origin colours and driven with plain three.js. The chosen continent lights up,
 * the camera turns to face it and an arc flies to the visitor's location.
 */

const CAMERA_DISTANCE = 300;
const MUTED_HEX = '#DCD4C3';
const PICKABLE_HEX = '#B3A78E';
const HOME_COLOUR = '#FAC510';

interface CountryFeature {
  properties: { continent: string; name: string };
  geometry: unknown;
}

// globe.json is a static asset (≈380 KB); fetch it once per session
let countriesPromise: Promise<CountryFeature[]> | null = null;
const loadCountries = () => {
  if (!countriesPromise) {
    countriesPromise = fetch('/data/globe.json')
      .then((response) => response.json())
      .then((json) => json.features as CountryFeature[])
      .catch((error) => {
        countriesPromise = null;
        throw error;
      });
  }
  return countriesPromise;
};

const hexToRgba = (hex: string, alpha: number) => {
  const colour = new Color(hex);
  return `rgba(${Math.round(colour.r * 255)}, ${Math.round(colour.g * 255)}, ${Math.round(colour.b * 255)}, ${alpha})`;
};

const supportsWebGL = () => {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
};

interface GlobeProps {
  continents: Continent[];
  selected: Continent | null;
  onSelect: (continent: Continent) => void;
  // the visitor's location: the arc ends here
  home: GeoPoint;
}

interface GlobeRuntime {
  globe: ThreeGlobe;
  controls: OrbitControls;
  targetDirection: Vector3 | null;
  reduceMotion: boolean;
}

const Globe: React.FC<GlobeProps> = ({ continents, selected, onSelect, home }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<GlobeRuntime | null>(null);
  // latest props for the long-lived event handlers
  const latest = useRef({ continents, onSelect });
  latest.current = { continents, onSelect };
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  // Build the scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!supportsWebGL()) {
      setStatus('failed');
      return;
    }

    let disposed = false;
    let frame = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cursor = 'grab';

    const scene = new Scene();
    const camera = new PerspectiveCamera(45, 1, 100, 1000);
    camera.position.set(0, 0, CAMERA_DISTANCE);
    scene.add(new AmbientLight('#FFFFFF', 1.25));
    const keyLight = new DirectionalLight('#FFFFFF', 1.2);
    keyLight.position.set(-400, 100, 400);
    const fillLight = new DirectionalLight('#FFF4DC', 0.8);
    fillLight.position.set(-200, 500, 200);
    scene.add(keyLight, fillLight);

    // Drag-to-rotate only; vertical swipes keep scrolling the page on phones
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.rotateSpeed = 0.5;
    controls.minPolarAngle = Math.PI / 5;
    controls.maxPolarAngle = Math.PI - Math.PI / 5;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.6;
    renderer.domElement.style.touchAction = 'pan-y';

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / Math.max(clientHeight, 1);
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    // Tap / click a country to pick its continent (ignored after a drag)
    const raycaster = new Raycaster();
    const pointer = new Vector2();
    let downAt: { x: number; y: number } | null = null;
    const continentAt = (event: PointerEvent): Continent | null => {
      const runtime = runtimeRef.current;
      if (!runtime) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      for (const hit of raycaster.intersectObject(runtime.globe, true)) {
        let object: any = hit.object;
        while (object && !object.__data) object = object.parent;
        const name = object?.__data?.properties?.continent;
        if (name) return latest.current.continents.find((continent) => continent.name === name) || null;
      }
      return null;
    };
    const onPointerDown = (event: PointerEvent) => {
      downAt = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (downAt && Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y) < 6) {
        const continent = continentAt(event);
        if (continent) latest.current.onSelect(continent);
      }
      downAt = null;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && !downAt) {
        renderer.domElement.style.cursor = continentAt(event) ? 'pointer' : 'grab';
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const animate = () => {
      const runtime = runtimeRef.current;
      const target = runtime?.targetDirection;
      if (runtime && target) {
        // turn the camera towards the chosen continent
        const direction = camera.position.clone().normalize();
        if (runtime.reduceMotion || direction.angleTo(target) < 0.003) {
          direction.copy(target);
          runtime.targetDirection = null;
        } else {
          direction.lerp(target, 0.07).normalize();
        }
        camera.position.copy(direction.multiplyScalar(CAMERA_DISTANCE));
        camera.lookAt(0, 0, 0);
      }
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };

    loadCountries()
      .then((countries) => {
        if (disposed) return;
        const globe = new ThreeGlobe();
        const material = globe.globeMaterial() as MeshPhongMaterial;
        material.color = new Color('#F7F2E8');
        material.emissive = new Color('#EFE8DA');
        material.emissiveIntensity = 0.1;
        material.shininess = 0.6;
        globe
          .hexPolygonsData(countries)
          .hexPolygonResolution(3)
          .hexPolygonMargin(0.45)
          .showAtmosphere(true)
          .atmosphereColor('#E9E1CF')
          .atmosphereAltitude(0.12)
          .pointColor(() => HOME_COLOUR)
          .pointAltitude(0.01)
          .pointRadius(0.9)
          .arcStroke(0.6)
          .arcAltitudeAutoScale(0.45)
          .arcDashLength(0.9)
          .arcDashGap(2)
          .arcDashInitialGap(1)
          .arcDashAnimateTime(reduceMotion ? 0 : 1600)
          .ringMaxRadius(4)
          .ringPropagationSpeed(2.5)
          .ringRepeatPeriod(reduceMotion ? 0 : 1100);
        scene.add(globe);
        container.appendChild(renderer.domElement);
        resize();
        runtimeRef.current = { globe, controls, targetDirection: null, reduceMotion };
        setStatus('ready');
        animate();
      })
      .catch(() => !disposed && setStatus('failed'));

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      runtimeRef.current = null;
    };
  }, []);

  // Highlight, arc, rings and camera follow the selection
  useEffect(() => {
    const runtime = runtimeRef.current;
    if (status !== 'ready' || !runtime) return;
    const { globe, controls } = runtime;
    const accent = selected?.accent_color || '#132B1E';
    const pickable = new Set(continents.map((continent) => continent.name));

    globe.hexPolygonColor((feature: any) => {
      const continentName = feature?.properties?.continent;
      if (selected && continentName === selected.name) return accent;
      return pickable.has(continentName) ? PICKABLE_HEX : MUTED_HEX;
    });

    const centre = selected ? CONTINENT_CENTRES[selected.slug] : null;
    globe
      .pointsData([{ ...home }])
      .arcsData(centre ? [{ startLat: centre.lat, startLng: centre.lng, endLat: home.lat, endLng: home.lng }] : [])
      .arcColor(() => [accent, HOME_COLOUR])
      .ringsData(
        centre
          ? [
              { ...centre, colour: accent },
              { ...home, colour: HOME_COLOUR }
            ]
          : [{ ...home, colour: HOME_COLOUR }]
      )
      .ringColor((ring: any) => (t: number) => hexToRgba(ring.colour, 1 - t));

    controls.autoRotate = !runtime.reduceMotion && !selected;
    if (centre) {
      // aim between the continent and home so the whole arc stays in view
      const from = globe.getCoords(centre.lat, centre.lng, 0);
      const to = globe.getCoords(home.lat, home.lng, 0);
      runtime.targetDirection = new Vector3(from.x, from.y, from.z)
        .normalize()
        .multiplyScalar(0.6)
        .add(new Vector3(to.x, to.y, to.z).normalize().multiplyScalar(0.4))
        .normalize();
    }
  }, [selected, continents, status, home]);

  // Without WebGL the continent picker beside the globe still works
  if (status === 'failed') return null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[300px] sm:h-[420px]"
      data-home={`${home.lat},${home.lng}`}
      role="img"
      aria-label="Interactive globe. Drag to spin, tap a continent to choose it."
    >
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <div className="h-[220px] w-[220px] sm:h-[320px] sm:w-[320px] rounded-full bg-[#F4EFE6] animate-pulse" />
        </div>
      )}
    </div>
  );
};

export default Globe;
