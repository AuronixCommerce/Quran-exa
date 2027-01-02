import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type Mood = "rest" | "listen" | "search" | "answer";
export type Chamber = ReturnType<typeof createChamber>;

/** Outline of the eight-pointed star that runs through the whole app. */
function khatam(outer: number, inner = outer * 0.765) {
  return Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 + Math.PI / 8,
      r = i % 2 ? outer : inner;
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
}
function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.5)");
  g.addColorStop(0.5, "rgba(255,255,255,.11)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
const noise = `
  float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/**
 * The room the conversation happens in: a dome of gold tracery, and an
 * armillary of brass star-rings around a living light. The light goes to
 * whichever `[data-light]` element in the page currently wants it, so it can
 * greet, move in to search, and then stand beside the answer.
 */
export function createChamber(host: HTMLElement, page: HTMLElement, still: boolean) {
  const small = Math.min(innerWidth, innerHeight) < 620;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  let density = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  renderer.setPixelRatio(density);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor("#041614");
  host.append(renderer.domElement);
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);

  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.z = 12;
  const pmrem = keep(new THREE.PMREMGenerator(renderer)),
    room = keep(new RoomEnvironment());
  scene.environment = keep(pmrem.fromScene(room, 0.03).texture);
  scene.environmentIntensity = 0.55;
  const glow = keep(glowTexture());

  // ----- Night behind everything
  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(40, 32, 24)),
    keep(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec3 p; void main(){
          vec3 c = mix(vec3(.004,.022,.022), vec3(.008,.062,.055), smoothstep(-.35,.25,p.y));
          c = mix(c, vec3(.003,.018,.024), smoothstep(.15,.75,p.y));
          c += vec3(.05,.03,.008)*smoothstep(-.05,-.42,p.y);
          gl_FragColor = vec4(c,1.); }`,
      }),
    ),
  );
  scene.add(sky);

  // ----- Dome: rows of khatam stars, joined the way tracery is
  const dome = new THREE.Group();
  scene.add(dome);
  {
    const points: THREE.Vector3[] = [],
      R = 15.5,
      n = new THREE.Vector3(),
      u = new THREE.Vector3(),
      v = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    const centre = (row: number, i: number) => {
      const lat = -0.62 + row * 0.36,
        lon = ((i + (row % 2) / 2) / 18) * Math.PI * 2;
      return n.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    };
    const rows = small ? 6 : 7;
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < 18; i++) {
        const c = centre(row, i).clone();
        u.crossVectors(up, c).normalize();
        v.crossVectors(c, u);
        const size = Math.cos(-0.62 + row * 0.36) * 2.35;
        for (const k of [1, 0.56]) {
          const ring = khatam(size * k).map((q) =>
            c.clone().multiplyScalar(R).addScaledVector(u, q.x).addScaledVector(v, q.y).setLength(R),
          );
          ring.forEach((a, j) => points.push(a, ring[(j + 1) % 16]));
          if (k === 1 && row + 1 < rows) {
            // Straps to the two stars above.
            for (const side of [0, row % 2 ? 1 : -1]) {
              const d = centre(row + 1, i + side).clone().multiplyScalar(R);
              const from = c.clone().multiplyScalar(R);
              points.push(from.clone().lerp(d, 0.42).setLength(R), from.clone().lerp(d, 0.6).setLength(R));
            }
          }
        }
      }
    const lines = new THREE.LineSegments(
      keep(new THREE.BufferGeometry().setFromPoints(points)),
      keep(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { time: { value: 0 }, heat: { value: 0 }, light: { value: new THREE.Vector3() } },
          vertexShader: `uniform vec3 light; varying float near; varying vec3 w;
            void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz;
              near = exp(-distance(p.xy, light.xy)*.24); gl_Position=projectionMatrix*viewMatrix*p; }`,
          fragmentShader: `uniform float time, heat; varying float near; varying vec3 w;
            void main(){ float wave = pow(.5+.5*sin(w.y*.55 - time*.55 + w.x*.2), 5.);
              float a = .07 + near*(.32+heat*.55) + wave*.1;
              gl_FragColor = vec4(mix(vec3(.36,.72,.6), vec3(1.,.79,.42), clamp(near*1.6+wave,0.,1.))*a, 1.); }`,
        }),
      ),
    );
    lines.name = "tracery";
    dome.add(lines);
  }
  const tracery = (dome.children[0] as THREE.LineSegments).material as THREE.ShaderMaterial;

  // ----- Motes: dust at rest, passages being gathered while searching
  const COUNT = small ? 520 : 1100;
  const seed = new Float32Array(COUNT * 4),
    home = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2,
      r = 3 + Math.random() * 10;
    home.set([Math.cos(a) * r, (Math.random() - 0.5) * 13, Math.sin(a) * r * 0.75 - 2.4], i * 3);
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const dust = keep(new THREE.BufferGeometry());
  dust.setAttribute("position", new THREE.BufferAttribute(home, 3));
  dust.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
  const moteUniforms = {
    time: { value: 0 },
    flow: { value: 0 },
    burst: { value: 9 },
    size: { value: 1 },
    scale: { value: 1 },
    light: { value: new THREE.Vector3() },
    map: { value: glow },
  };
  const motes = new THREE.Points(
    dust,
    keep(
      new THREE.ShaderMaterial({
        uniforms: moteUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 seed; uniform float time, flow, burst, size, scale; uniform vec3 light; varying float a; varying vec3 tint;
          void main(){
            vec3 rest = position + vec3(sin(time*.11+seed.x*40.), sin(time*.09+seed.y*40.), cos(time*.1+seed.z*40.))*.55;
            // Gathered: each mote leaves the dome and spirals into the light.
            float t = fract(seed.x + time*(.2+seed.y*.18));
            float pull = pow(t, 1.9);
            vec3 away = rest - light;
            float turn = pull*(4.6+seed.z*2.4);
            away.xz = mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*away.xz;
            float lift = pull*1.3; away.xy = mat2(cos(lift),-sin(lift),sin(lift),cos(lift))*away.xy;
            vec3 drawn = light + away*(1.-pull);
            vec3 p = mix(rest, drawn, flow*step(seed.w, .82));
            // Released: a shell of light goes out when an answer arrives.
            vec3 dir = normalize(vec3(seed.x-.5, seed.y-.5, seed.z-.5));
            float shell = clamp(burst*.62 - seed.w*.22, 0., 1.);
            float live = step(seed.w,.5)*smoothstep(0.,.05,shell)*(1.-shell);
            p = mix(p, light + dir*scale*(1.+ (1.-pow(1.-shell,3.))*7.), step(.001, live));
            vec4 v = viewMatrix*vec4(p,1.);
            float spark = .5+.5*sin(time*(1.+seed.y*2.)+seed.x*50.);
            a = mix(.12+.34*spark*seed.y, smoothstep(0.,.14,t)*(.3+.6*pull), flow) + live*1.3;
            tint = mix(vec3(.55,.95,.8), vec3(1.,.8,.43), step(.42, seed.z));
            gl_PointSize = size*(.045+.085*seed.y*seed.y+live*.06)*(1.+flow*.35)/-v.z;
            gl_Position = projectionMatrix*v; }`,
        fragmentShader: `uniform sampler2D map; varying float a; varying vec3 tint;
          void main(){ float g=texture2D(map, gl_PointCoord).a; gl_FragColor=vec4(tint*g*a*1.5,1.); }`,
      }),
    ),
  );
  motes.frustumCulled = false;
  scene.add(motes);

  // ----- The light and its brass rings. Built at radius 1.
  const orb = new THREE.Group();
  scene.add(orb);
  const coreUniforms = { time: { value: 0 }, heat: { value: 0 }, beat: { value: 0 } };
  const core = new THREE.Mesh(
    keep(new THREE.IcosahedronGeometry(0.31, small ? 24 : 40)),
    keep(
      new THREE.ShaderMaterial({
        uniforms: coreUniforms,
        vertexShader: `${noise} uniform float time, heat, beat; varying vec3 n, e; varying float h;
          void main(){ float s = time*(.55+heat*1.5);
            h = noise(normal*2.3+vec3(0.,-s,s*.4))*.65 + noise(normal*5.1+vec3(s*.7,-s*1.6,0.))*.35;
            vec3 p = position*(1. + (h-.5)*(.34+heat*.5+beat*.35) + beat*.12);
            vec4 v = modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }`,
        fragmentShader: `uniform float heat, beat; varying vec3 n, e; varying float h;
          void main(){ float f = pow(1.-max(dot(n,e),0.),1.6);
            float grain = smoothstep(.3,.78,h);
            vec3 c = mix(vec3(.86,.42,.07), vec3(1.,.7,.26), grain);
            c = mix(c, vec3(1.,.95,.76), pow(grain,1.7)*(.85+heat*.15));
            c = mix(c, vec3(.13,.72,.52), f*.8);
            gl_FragColor = vec4(c*(.92+heat*.22+beat*.3),1.); }`,
      }),
    ),
  );
  orb.add(core);
  const halo = (color: string, size: number, strength: number) => {
    const s = new THREE.Sprite(
      keep(
        new THREE.SpriteMaterial({
          map: glow,
          color,
          opacity: strength,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    s.scale.setScalar(size);
    orb.add(s);
    return s;
  };
  const warm = halo("#ffbd5c", 2.5, 0.48),
    cool = halo("#2ed3a3", 5.4, 0.26);

  const brass = keep(
    new THREE.MeshPhysicalMaterial({
      color: "#e7bd6b",
      metalness: 1,
      roughness: 0.2,
      clearcoat: 0.5,
      emissive: "#6b3c08",
      emissiveIntensity: 0.35,
    }),
  );
  const enamel = keep(
    new THREE.MeshPhysicalMaterial({
      color: "#0d7c62",
      metalness: 0.35,
      roughness: 0.16,
      clearcoat: 1,
      emissive: "#04382b",
      emissiveIntensity: 0.6,
    }),
  );
  const starRing = (outer: number, width: number, depth: number) => {
    const shape = new THREE.Shape(khatam(outer));
    shape.holes.push(new THREE.Path(khatam(outer - width).reverse()));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    g.translate(0, 0, -depth / 2);
    return keep(g);
  };
  const rings = [
    new THREE.Mesh(starRing(0.66, 0.055, 0.07), brass),
    new THREE.Mesh(starRing(0.82, 0.045, 0.1), enamel),
    new THREE.Mesh(starRing(1, 0.05, 0.06), brass),
  ];
  orb.add(...rings);
  const hoop = new THREE.Mesh(keep(new THREE.TorusGeometry(1.17, 0.012, 10, 120)), brass);
  orb.add(hoop);
  const shock = new THREE.Mesh(
    keep(new THREE.RingGeometry(0.988, 1, 128)),
    keep(
      new THREE.MeshBasicMaterial({
        color: "#ffdf9d",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  orb.add(shock);

  // ----- One lamp for every source an answer stands on
  const lampShape = keep(new THREE.OctahedronGeometry(0.06, 0)),
    lamps = Array.from({ length: 6 }, () => {
      const g = new THREE.Group(),
        body = new THREE.Mesh(
          lampShape,
          keep(new THREE.MeshBasicMaterial({ color: "#fff0c4" })),
        ),
        s = new THREE.Sprite(
          keep(
            new THREE.SpriteMaterial({
              map: glow,
              color: "#ffc768",
              transparent: true,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            }),
          ),
        );
      g.add(body, s);
      g.scale.setScalar(0);
      orb.add(g);
      return { g, s, on: 0 };
    });
  const key = new THREE.DirectionalLight("#fff0cf", 1.5);
  key.position.set(-4, 6, 8);
  const inner = new THREE.PointLight("#ffbf5c", 5, 7, 1.6);
  orb.add(inner);
  scene.add(key);

  // ----- Motion
  let mood: Mood = "rest",
    lit = 0,
    flared = -1,
    beat = 0,
    heat = 0,
    flow = 0,
    spin = 0,
    time = 0,
    last = performance.now(),
    raf = 0,
    width = 1,
    height = 1,
    tx = 0,
    ty = 0,
    px = 0,
    py = 0,
    burst = 9,
    slow = 0,
    settled = false,
    slots: HTMLElement[] = [],
    tick = 0;
  const at = new THREE.Vector3(0, 0, 0),
    speed = new THREE.Vector3(),
    goal = new THREE.Vector3();
  let radius = 0.01,
    want = 0.01;
  const turn = rings.map(() => new THREE.Vector3());
  const span = () => 2 * Math.tan(((camera.fov / 2) * Math.PI) / 180) * camera.position.z;

  function place() {
    if (tick++ % 8 === 0) {
      // A higher data-light asks more loudly; equals go to the latest.
      slots = [...page.querySelectorAll<HTMLElement>("[data-light]")].sort(
        (a, b) => Number(b.dataset.light) - Number(a.dataset.light) || (a.compareDocumentPosition(b) & 4 ? 1 : -1),
      );
    }
    const unit = span() / height,
      frameBox = host.getBoundingClientRect();
    for (const slot of slots) {
      const box = slot.getBoundingClientRect();
      if (!box.width || !slot.isConnected) continue;
      const clip = slot.closest(".message-scroll")?.getBoundingClientRect();
      const x = box.left - frameBox.left + box.width / 2,
        y = box.top + box.height / 2;
      const inside = !clip || (y > clip.top + 4 && y < clip.bottom - 4);
      goal.set((x - width / 2) * unit, -(y - frameBox.top - height / 2) * unit, 0);
      want = inside ? (box.width / 2) * unit * 0.78 : 0.0001;
      return;
    }
    want = 0.0001;
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const gap = now - last,
      dt = Math.min(0.04, gap / 1000);
    last = now;
    // Ease off on devices that cannot keep up.
    if (time > 2 && gap > 30) slow++;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 40 && density > 0.8) {
      density *= 0.78;
      renderer.setPixelRatio(density);
      renderer.setSize(width, height);
      slow = 0;
    }
    draw(dt);
  }
  function draw(dt: number) {
    time += dt;
    place();
    const ease = (k: number) => 1 - Math.exp(-k * dt);
    if (!settled || still) {
      at.copy(goal);
      radius = still ? want : want * 0.2;
      settled = true;
    }
    // A spring, so the light swings slightly as it travels.
    speed.addScaledVector(goal.clone().sub(at), 46 * dt).multiplyScalar(Math.exp(-9.5 * dt));
    at.addScaledVector(speed, dt * 1.6);
    radius += (want - radius) * ease(6.5);
    orb.position.copy(at);
    orb.visible = radius > 0.012;
    orb.scale.setScalar(Math.max(0.001, radius));
    px += (tx - px) * ease(4);
    py += (ty - py) * ease(4);

    const hot = mood === "search" ? 1 : mood === "listen" ? 0.4 : mood === "answer" ? 0.3 : 0.06;
    heat += (hot - heat) * ease(3);
    flow += ((mood === "search" ? 1 : 0) - flow) * ease(mood === "search" ? 1.8 : 3.4);
    beat *= Math.exp(-5.5 * dt);
    burst += dt;
    spin += dt * (0.3 + heat * 2.3 + beat * 2.4);

    // Rings: loose at rest, flat and facing you while you type, whirling in a search.
    const open = mood === "listen" ? 0.16 : mood === "search" ? 1.25 : mood === "answer" ? 0.5 : 0.72;
    rings.forEach((ring, i) => {
      const s = i % 2 ? -1 : 1,
        whirl = mood === "search" ? spin * (1 + i * 0.28) : Math.sin(time * 0.42 + i * 2.1) * 0.9;
      const target = turn[i].set(
        Math.sin(whirl * (i === 1 ? 1 : 0.8) + i) * open + py * 0.28,
        Math.cos(whirl * 0.9 + i * 1.3) * open + px * 0.38,
        spin * 0.42 * s + i * 0.39,
      );
      ring.rotation.x += (target.x - ring.rotation.x) * ease(4);
      ring.rotation.y += (target.y - ring.rotation.y) * ease(4);
      ring.rotation.z = target.z;
    });
    hoop.rotation.set(1.18 + py * 0.25, px * 0.35 + Math.sin(time * 0.3) * 0.2, time * 0.1);
    core.rotation.y = time * 0.2;
    coreUniforms.time.value = time;
    coreUniforms.heat.value = heat;
    coreUniforms.beat.value = beat;
    warm.scale.setScalar(2.35 + heat * 0.8 + beat * 1.1 + Math.sin(time * 1.3) * 0.07);
    warm.material.opacity = 0.34 + heat * 0.2 + beat * 0.25;
    cool.material.opacity = 0.2 + heat * 0.16;
    inner.intensity = 4 + heat * 7 + beat * 9;
    inner.distance = 5 * Math.max(0.3, radius);

    const ring = Math.min(1, burst / 1.15);
    shock.scale.setScalar(0.5 + (1 - Math.pow(1 - ring, 3)) * 4.6);
    shock.material.opacity = ring < 1 ? 0.34 * Math.pow(1 - ring, 1.6) : 0;

    lamps.forEach((lamp, i) => {
      const shown = mood !== "search" && i < lit ? 1 : 0;
      lamp.on += (shown - lamp.on) * ease(3.5 - i * 0.3);
      const a = time * 0.34 + (i / Math.max(1, lit)) * Math.PI * 2,
        bright = flared === i ? 1.9 : 1;
      lamp.g.position
        .set(Math.cos(a) * 1.17, Math.sin(a) * 1.17, 0)
        .applyEuler(hoop.rotation)
        .multiplyScalar(0.25 + lamp.on * 0.75);
      lamp.g.scale.setScalar(lamp.on * bright);
      lamp.s.scale.setScalar(0.62 + Math.sin(time * 2 + i) * 0.05);
    });

    dome.rotation.y = time * 0.011 + px * 0.05;
    dome.rotation.x = py * 0.035 - 0.04;
    moteUniforms.time.value = time;
    moteUniforms.flow.value = flow;
    moteUniforms.burst.value = burst;
    moteUniforms.scale.value = Math.max(0.2, radius);
    moteUniforms.light.value.copy(at);
    tracery.uniforms.time.value = time;
    tracery.uniforms.heat.value = heat + beat * 0.5 + Math.max(0, 1 - burst) * 0.9;
    tracery.uniforms.light.value.copy(at);
    renderer.render(scene, camera);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    if (still) {
      draw(0.016);
      // No travel or spin: redraw only often enough to stay beside its slot.
      raf = window.setTimeout(run, 120) as unknown as number;
    } else raf = requestAnimationFrame(frame);
  }
  const resize = () => {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    renderer.setSize(width, height);
    moteUniforms.size.value = height * density * 1.5;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const size = new ResizeObserver(resize);
  size.observe(host);
  resize();
  const move = (e: PointerEvent) => {
    tx = (e.clientX / innerWidth - 0.5) * 2;
    ty = (e.clientY / innerHeight - 0.5) * 2;
  };
  if (!still) window.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("visibilitychange", run);
  run();
  return {
    mood(next: Mood) {
      if (next === "answer" && mood === "search") {
        if (!still) burst = 0;
        beat = 1.2;
      }
      mood = next;
    },
    /** A key was pressed, or the light was touched. */
    pulse(strength = 0.35) {
      beat = Math.min(1.3, beat + strength);
    },
    lamps(count: number) {
      lit = Math.min(lamps.length, count);
    },
    flare(index: number) {
      flared = index;
    },
    dispose() {
      cancelAnimationFrame(raf);
      clearTimeout(raf);
      size.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", run);
      trash.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
