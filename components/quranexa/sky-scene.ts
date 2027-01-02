import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type Star = { id: number; size: number; meccan: boolean; label: string };

/** Eight-pointed khatam, drawn once and used for every star. */
function khatam() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!;
  c.translate(64, 64);
  const glow = c.createRadialGradient(0, 0, 4, 0, 0, 62);
  glow.addColorStop(0, "rgba(255,255,255,.55)");
  glow.addColorStop(0.45, "rgba(255,255,255,.13)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = glow;
  c.fillRect(-64, -64, 128, 128);
  c.fillStyle = "#fff";
  for (let i = 0; i < 2; i++) {
    c.save();
    c.rotate((i * Math.PI) / 4);
    c.fillRect(-20, -20, 40, 40);
    c.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSky(
  host: HTMLElement,
  labelHost: HTMLElement,
  {
    stars,
    still,
    onPick,
  }: { stars: Star[]; still: boolean; onPick: (id: number) => void },
) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const home = new THREE.Vector3(0, 21, 17);
  camera.position.copy(home).multiplyScalar(still ? 1 : 1.9);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.minDistance = 7;
  orbit.maxDistance = 42;
  orbit.maxPolarAngle = Math.PI * 0.49;
  orbit.autoRotate = !still;
  orbit.autoRotateSpeed = 0.28;
  // One finger still scrolls the page vertically on phones.
  renderer.domElement.style.touchAction = "pan-y";

  const count = stars.length,
    place = stars.map((_, i) => {
      const turn = i * 2.39996,
        radius = 1.12 * Math.sqrt(i) + (i ? 0.55 : 0);
      return new THREE.Vector3(
        Math.cos(turn) * radius,
        Math.sin(i * 1.7) * 0.62 + 2.1 * Math.exp(-i / 9),
        Math.sin(turn) * radius,
      );
    });
  const gold = new THREE.Color("#ffd88a"),
    mint = new THREE.Color("#7fe3c4");
  const color = new Float32Array(count * 3),
    size = new Float32Array(count),
    shade = new Float32Array(count).fill(1),
    done = new Float32Array(count);
  stars.forEach((s, i) => {
    (s.meccan ? gold : mint).toArray(color, i * 3);
    size[i] = 0.62 + Math.sqrt(s.size) * 0.105;
  });
  const geometry = new THREE.BufferGeometry().setFromPoints(place);
  geometry.setAttribute("tint", new THREE.BufferAttribute(color, 3));
  geometry.setAttribute("scale", new THREE.BufferAttribute(size, 1));
  geometry.setAttribute("shade", new THREE.BufferAttribute(shade, 1));
  geometry.setAttribute("done", new THREE.BufferAttribute(done, 1));
  const texture = khatam();
  const uniforms = {
    map: { value: texture },
    time: { value: 0 },
    height: { value: 1 },
    chosen: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 tint; attribute float scale, shade, done;
      uniform float time, height, chosen;
      varying vec3 vTint; varying float vShade, vDone, vChosen;
      void main() {
        vTint = tint; vDone = done;
        vChosen = 1.0 - step(0.5, abs(float(gl_VertexID) - chosen));
        float flicker = 0.9 + 0.1 * sin(time * 1.4 + position.x * 7.0 + position.z * 3.0);
        vShade = shade * flicker;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = scale * (1.0 + vChosen * 0.2) * height * 1.45 / -seen.z;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform float time;
      varying vec3 vTint; varying float vShade, vDone, vChosen;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float a = time * 0.25 * vChosen;
        p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
        vec4 star = texture2D(map, p + 0.5);
        float r = length(p);
        float ring = max(vDone, vChosen) * smoothstep(0.018, 0.0, abs(r - 0.36));
        vec3 body = mix(vTint, vec3(1.0, 0.98, 0.92), star.a * star.a * 0.45 + vChosen * 0.3);
        float alpha = (star.a + ring) * vShade;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(body, alpha);
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new THREE.Points(geometry, material));

  // Three quiet rings give the spiral a floor to sit on.
  const ring = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 161 }, (_, i) => {
        const a = (i / 160) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      }),
    ),
    ringMaterial = new THREE.LineBasicMaterial({
      color: "#e7cf94",
      transparent: true,
      opacity: 0.16,
    });
  for (const radius of [4.6, 8.9, 13.4]) {
    const line = new THREE.Line(ring, ringMaterial);
    line.scale.setScalar(radius);
    line.position.y = -0.7;
    scene.add(line);
  }
  const dust = new THREE.BufferGeometry();
  const grains = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2,
      r = 9 + Math.random() * 40;
    grains.set([Math.cos(a) * r, (Math.random() - 0.4) * 24, Math.sin(a) * r], i * 3);
  }
  dust.setAttribute("position", new THREE.BufferAttribute(grains, 3));
  const dustMaterial = new THREE.PointsMaterial({
    color: "#cfe9dc",
    size: 0.05,
    transparent: true,
    opacity: 0.55,
  });
  scene.add(new THREE.Points(dust, dustMaterial));

  const tags = stars.map((s) => {
    const tag = document.createElement("span");
    tag.textContent = s.label;
    labelHost.append(tag);
    return tag;
  });
  let width = 1,
    height = 1,
    paused = false,
    visible = true,
    raf = 0,
    shown = "all",
    chosen = 0,
    flight: { from: THREE.Vector3; to: THREE.Vector3; at: number } | null = still
      ? null
      : { from: camera.position.clone(), to: home.clone(), at: 0 };
  const aim = new THREE.Vector3(),
    point = new THREE.Vector3();
  const spots = stars.map(() => ({ x: 0, y: 0, depth: 0, on: false }));

  function resize() {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.fov = width < 560 ? 58 : 42;
    camera.updateProjectionMatrix();
    uniforms.height.value = height * renderer.getPixelRatio() * (width < 560 ? 0.75 : 1);
    draw(0);
  }
  function label() {
    const used: { x: number; y: number; w: number }[] = [];
    spots.forEach((spot, i) => {
      point.copy(place[i]).project(camera);
      spot.x = ((point.x + 1) / 2) * width;
      spot.y = ((1 - point.y) / 2) * height;
      spot.depth = camera.position.distanceTo(place[i]);
      spot.on = point.z < 1 && shade[i] > 0.5;
    });
    const order = spots
      .map((_, i) => i)
      .sort((a, b) =>
        a === chosen ? -1 : b === chosen ? 1 : spots[a].depth / size[a] - spots[b].depth / size[b],
      );
    const limit = width < 560 ? 9 : 22;
    for (const i of order) {
      const { x, y, on } = spots[i],
        w = stars[i].label.length * 6.4 + 16;
      const clear =
        on &&
        used.length < limit &&
        x > w / 2 &&
        x < width - w / 2 &&
        y > 64 &&
        y < height - 30 &&
        !used.some((u) => Math.abs(u.x - x) < (u.w + w) / 2 && Math.abs(u.y - y) < 21);
      tags[i].className = clear ? (i === chosen ? "on chosen" : "on") : "";
      if (!clear) continue;
      used.push({ x, y, w });
      tags[i].style.transform = `translate(${x.toFixed(1)}px,${(y + 7 + (size[i] * height * 0.29) / spots[i].depth).toFixed(1)}px) translateX(-50%)`;
    }
  }
  function draw(step: number) {
    if (flight) {
      flight.at = Math.min(1, flight.at + step / 1.5);
      const e = 1 - Math.pow(1 - flight.at, 4);
      camera.position.lerpVectors(flight.from, flight.to, e);
      orbit.target.lerp(aim, still ? 1 : 0.09);
      if (flight.at === 1) flight = null;
    } else orbit.target.lerp(aim, 0.09);
    orbit.update(step);
    uniforms.time.value += paused ? 0 : step;
    renderer.render(scene, camera);
    label();
  }
  let last = performance.now();
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(step);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }
  function go(i: number) {
    chosen = i;
    uniforms.chosen.value = i;
    aim.copy(place[i]);
    const away = camera.position.clone().sub(orbit.target).normalize();
    away.y = Math.max(0.35, away.y);
    flight = {
      from: camera.position.clone(),
      to: place[i].clone().add(away.normalize().multiplyScalar(13)),
      at: still ? 0.999 : 0,
    };
  }
  let down: { x: number; y: number } | null = null;
  const press = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY };
    flight = null;
  };
  const release = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return;
    const box = host.getBoundingClientRect(),
      x = e.clientX - box.left,
      y = e.clientY - box.top;
    let best = -1,
      near = 34;
    spots.forEach((s, i) => {
      if (!s.on) return;
      const gap = Math.hypot(s.x - x, s.y - y);
      if (gap < near) {
        near = gap;
        best = i;
      }
    });
    if (best >= 0) {
      go(best);
      onPick(stars[best].id);
    }
  };
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerup", release);
  const watch = new ResizeObserver(resize);
  watch.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(host);
  document.addEventListener("visibilitychange", run);
  resize();
  run();

  return {
    focus: (id: number) => go(stars.findIndex((s) => s.id === id)),
    reset() {
      aim.set(0, 0, 0);
      flight = { from: camera.position.clone(), to: home.clone(), at: still ? 0.999 : 0 };
    },
    filter(kind: string) {
      shown = kind;
      stars.forEach((s, i) => {
        shade[i] = shown === "all" || (shown === "meccan") === s.meccan ? 1 : 0.1;
      });
      geometry.attributes.shade.needsUpdate = true;
    },
    pause(value: boolean) {
      paused = value;
      orbit.autoRotate = !value && !still;
    },
    read(ids: number[]) {
      stars.forEach((s, i) => (done[i] = ids.includes(s.id) ? 0.8 : 0));
      geometry.attributes.done.needsUpdate = true;
    },
    dispose() {
      cancelAnimationFrame(raf);
      watch.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", run);
      orbit.dispose();
      for (const item of [geometry, dust, ring, material, dustMaterial, ringMaterial, texture])
        (item as { dispose(): void }).dispose();
      renderer.dispose();
      canvas.remove();
      labelHost.replaceChildren();
    },
  };
}
