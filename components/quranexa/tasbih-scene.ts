import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const BEADS = 33;
/** A strand of 33 beads that moves on by one bead for every count. */
export function createTasbih(host: HTMLElement, still: boolean) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, -0.35, 14);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const light = pmrem.fromScene(room, 0.04).texture;
  scene.environment = light;
  scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight("#ffe3ab", 2.4);
  key.position.set(-3, 5, 6);
  scene.add(key);

  const strand = new THREE.Group();
  scene.add(strand);
  const path = new THREE.CatmullRomCurve3(
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const pinch = Math.pow(Math.max(0, -Math.cos(a)), 6);
      return new THREE.Vector3(
        Math.sin(a) * (2.75 - pinch * 0.5),
        Math.cos(a) * 2.6 - pinch * 0.25,
        Math.sin(a * 2) * 0.24,
      );
    }),
    true,
  );
  const ball = new THREE.SphereGeometry(0.235, 40, 28);
  const jade = new THREE.MeshPhysicalMaterial({
    color: "#0a6b53",
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    sheen: 0.4,
    sheenColor: new THREE.Color("#8ff0cf"),
  });
  const counted = jade.clone();
  counted.color.set("#e2b45b");
  counted.metalness = 0.35;
  const brass = new THREE.MeshStandardMaterial({
    color: "#e4c27a",
    metalness: 1,
    roughness: 0.22,
  });
  const cord = new THREE.TubeGeometry(path, 260, 0.032, 8, true),
    thread = new THREE.MeshStandardMaterial({ color: "#d9c08b", roughness: 0.7 });
  strand.add(new THREE.Mesh(cord, thread));
  const beads = Array.from({ length: BEADS }, () => {
    const mesh = new THREE.Mesh(ball, jade);
    strand.add(mesh);
    return mesh;
  });
  // The long imam bead and its tassel hang at the foot of the loop.
  const foot = new THREE.Group(),
    end = path.getPointAt(0.5);
  foot.position.copy(end);
  const neck = new THREE.CylinderGeometry(0.12, 0.17, 0.85, 24),
    knot = new THREE.SphereGeometry(0.2, 24, 18),
    skirt = new THREE.CylinderGeometry(0.11, 0.3, 1.05, 24, 1, true);
  const silk = new THREE.MeshStandardMaterial({
    color: "#0c5a4b",
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const a = new THREE.Mesh(neck, brass),
    b = new THREE.Mesh(knot, brass),
    c = new THREE.Mesh(skirt, silk);
  a.position.y = -0.42;
  b.position.y = -0.95;
  c.position.y = -1.55;
  foot.add(a, b, c);
  strand.add(foot);

  let goal = 0,
    shift = 0,
    speed = 0,
    raf = 0,
    visible = true,
    last = performance.now(),
    time = 0,
    tiltX = 0,
    tiltY = 0;
  function pose() {
    beads.forEach((bead, i) => {
      // Counted beads gather on one side, the rest wait on the other.
      const order = i - shift;
      const waiting = THREE.MathUtils.clamp(order, -1, 0) + 1; // 1 before, 0 after
      const from = 0.54 + ((i + 0.5) / BEADS) * 0.76,
        u = from - (1 - waiting) * 0.09;
      const at = path.getPointAt((((u % 1) + 1) % 1));
      bead.position.copy(at);
      bead.position.z += Math.sin(waiting * Math.PI) * 0.62;
      const lift = 1 + Math.sin(waiting * Math.PI) * 0.32;
      bead.scale.setScalar(lift);
      bead.material = order <= -0.5 ? counted : jade;
    });
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const step = Math.min(0.04, (now - last) / 1000);
    last = now;
    time += step;
    if (still) shift = goal;
    else {
      speed += ((goal - shift) * 190 - speed * 23) * step;
      shift += speed * step;
      strand.rotation.y += (tiltX * 0.5 + Math.sin(time * 0.5) * 0.13 - strand.rotation.y) * 0.06;
      strand.rotation.x += (tiltY * 0.3 - strand.rotation.x) * 0.06;
      foot.rotation.z = Math.sin(time * 1.1) * 0.06 - speed * 0.014;
    }
    pose();
    renderer.render(scene, camera);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  const move = (e: PointerEvent) => {
    const box = host.getBoundingClientRect();
    tiltX = ((e.clientX - box.left) / box.width - 0.5) * 2;
    tiltY = ((e.clientY - box.top) / box.height - 0.5) * 2;
  };
  host.addEventListener("pointermove", move);
  const size = new ResizeObserver(() => {
    const w = host.clientWidth || 1,
      h = host.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.86 ? 12.1 / (w / h) : 14;
    camera.updateProjectionMatrix();
  });
  size.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(host);
  document.addEventListener("visibilitychange", run);
  run();
  return {
    /** Show how many beads of the current strand have passed. */
    set(count: number) {
      const next = count === 0 ? 0 : ((count - 1) % BEADS) + 1;
      if (next < goal) {
        // A finished strand starts again from the first bead.
        shift = 0;
        speed = 0;
      }
      goal = next;
    },
    dispose() {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", run);
      size.disconnect();
      seen.disconnect();
      for (const item of [ball, cord, neck, knot, skirt, jade, counted, brass, thread, silk, light, pmrem, room])
        item.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
