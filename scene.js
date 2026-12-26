import { facade, links, water } from "./night.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function createCity(el, select) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 1, 0.15, 180);
  const renderer = new T.WebGLRenderer({ antialias: true });
  const canvas = renderer.domElement;
  el.append(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  scene.background = new T.Color(0x0b264a);
  scene.fog = new T.FogExp2(0x0b264a, 0.016);
  const controls = new OrbitControls(cam, canvas);
  controls.minDistance = 6;
  controls.maxDistance = 62;
  controls.maxPolarAngle = 1.35;
  controls.minPolarAngle = 0.1;
  const tourButton = document.querySelector("#tour");
  let cruising = false,
    elapsed = 0;
  const startEye = new T.Vector3(),
    startAim = new T.Vector3();
  const track = (points) =>
    new T.CatmullRomCurve3(
      points.map((v) => new T.Vector3(...v)),
      true,
    );
  const eye = track([
    [14, 17, 29],
    [4, 10, 26],
    [-12, 9, 23],
    [-23, 14, 11],
    [-10, 21, 26],
    [9, 15, 22],
    [22, 12, 12],
    [26, 19, 23],
  ]);
  const aim = track([
    [0, 4.25, 0],
    [-1, 5.85, 3],
    [-3, 5.85, 1],
    [-2, 5.6, 0],
    [0, 4.95, 1],
    [2, 5.8, 0],
    [3, 5.8, -1],
    [1, 4.85, 0],
  ]);
  function tour(on) {
    cruising = on;
    tourButton.classList.toggle("active", on);
    tourButton.setAttribute("aria-pressed", String(on));
    tourButton.title = on ? "停止巡航" : "镜头巡航";
    if (on) {
      elapsed = 0;
      startEye.copy(cam.position);
      startAim.copy(controls.target);
    }
  }
  controls.addEventListener("start", () => tour(false));
  function travel(dt) {
    elapsed += dt;
    const phase = (elapsed % 56) / 56,
      blend = T.MathUtils.smoothstep(elapsed, 0, 2.4);
    cam.position.lerpVectors(startEye, eye.getPoint(phase), blend);
    controls.target.lerpVectors(startAim, aim.getPoint(phase), blend);
  }
  function reset() {
    tour(false);
    controls.target.set(0, 4.25, 0);
    cam.position.set(14, 17, 29);
    controls.update();
  }
  reset();
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    renderer.setSize(w, h);
    cam.aspect = w / h;
    cam.fov =
      w <= 980
        ? Math.min(74, Math.max(51, 38 / cam.aspect))
        : Math.max(39, 50 / cam.aspect);
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(el);
  resize();
  let seed = 120;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cube = new T.BoxGeometry(),
    blocks = [],
    roads = [],
    pins = [],
    landmarks = [];
  const river = (x) => 8 + 2.3 * Math.sin(0.22 * x);
  function block(x, y, z, w, h, d, color, angle = 0) {
    roads.push({ x, y, z, w, h, d, color, angle });
  }
  block(0, -0.14, 0, 170, 0.2, 170, 0x05142a);
  const mode = { value: 0 };
  const time = { value: 0 },
    glass = facade(mode, time);
  // 共享径向纹理，为楼冠和桥灯添加局部光晕。
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d");
  const fill = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, "white");
  fill.addColorStop(0.2, "#ffffff70");
  fill.addColorStop(1, "#ffffff00");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(glowCanvas);
  const beacons = [];
  function glow(x, y, z, color, scale, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        color,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(scale);
    scene.add(sprite);
    if (color === 0xff5231 || color === 0xffce75) beacons.push(sprite);
  }
  function tower(x, z, w, d, h, name) {
    const index = blocks.length;
    blocks.push({
      x,
      y: h / 2,
      z,
      w,
      h,
      d,
      name: name || "云港大厦 " + String(index + 1).padStart(4, "0"),
    });
    if (name) {
      // 玻璃塔楼的裙房、竖向龙骨与独立楼冠
      const tint = index === 1 ? 0xffc575 : 0x89eaff;
      for (const sign of [-1, 1]) {
        for (const j of [-1, 1]) {
          block(
            x + sign * w * 0.5,
            h * 0.5,
            z + j * d * 0.5,
            0.062,
            h,
            0.062,
            tint,
          );
        }
        for (let j = -2; j <= 2; j++) {
          block(
            x + j * w * 0.16,
            h * 0.5,
            z + sign * d * 0.5,
            0.038,
            h,
            0.035,
            0x427599,
          );
        }
      }
      block(x, 0.36, z, w + 0.32, 0.72, d + 0.28, 0x183554);
      for (let k = 1; k <= 4; k++)
        block(x, k * 0.18, z, w + 0.35, 0.022, d + 0.31, tint);
      let top = h;
      if (index === 0) {
        for (let k = 0; k < 4; k++) {
          const width = w * (0.88 - 0.175 * k);
          block(x, top + 0.16, z, width, 0.32, width * 0.88, 0x184578);
          for (let j = -2; j <= 2; j++)
            block(
              x + j * width * 0.18,
              top + 0.16,
              z + width * 0.44,
              0.022,
              0.32,
              0.032,
              tint,
            );
          top += 0.32;
          block(x, top, z, width + 0.035, 0.042, width * 0.88 + 0.035, tint);
        }
        block(x, top + 0.48, z, 0.038, 0.96, 0.038, 0xcfedff);
        glow(x, top + 0.97, z, 0xff5231, 0.64, 1);
      } else if (index === 1) {
        for (const side of [-1, 1]) {
          block(x + side * w * 0.43, h + 0.44, z, 0.18, 0.88, d, 0x25537a);
          block(
            x + side * w * 0.43,
            h + 0.44,
            z + d * 0.5,
            0.08,
            0.88,
            0.04,
            tint,
          );
        }
        block(x, h + 0.9, z, w, 0.09, d, 0x977042);
        block(x, h + 0.92, z + d * 0.5, w, 0.045, 0.045, tint);
        for (let k = 0; k < 4; k++)
          block(x, h + 0.16 + k * 0.15, z, w * 0.63, 0.052, d * 0.69, 0x63889f);
        top += 0.9;
      } else {
        for (let j = 0; j < 9; j++) {
          const height = 0.25 + j * 0.12;
          block(
            x + ((j - 4) * w) / 9,
            h + height / 2,
            z,
            w / 9,
            height,
            d,
            0x21648c,
          );
          block(x + ((j - 4) * w) / 9, h + height, z, w / 9, 0.06, d, tint);
          block(
            x + ((j - 4) * w) / 9,
            h + height * 0.5,
            z + d * 0.5,
            0.025,
            height,
            0.025,
            0x79cfde,
          );
          for (const sign of [-1, 1])
            block(
              x + sign * w * 0.5,
              h + 0.58,
              z + ((j - 4) * d) / 9,
              0.025,
              1.14,
              0.024,
              0x6496b8,
            );
        }
        top += 1.21;
      }
      glow(x, top - 0.21, z, tint, 4.2, 0.57);
      landmarks.push({ index, pos: new T.Vector3(x, top + 0.65, z) });
    } else if (Math.hypot(x, z) < 32 && h > 0.45) {
      const roof = 0x253d53;
      block(x - w * 0.12, h + 0.068, z, w * 0.51, 0.135, d * 0.42, roof);
      for (let k = 0; k < 3; k++)
        block(
          x + w * 0.27,
          h + 0.047,
          z + d * (k - 1) * 0.2,
          w * 0.15,
          0.094,
          d * 0.14,
          0x3e566a,
        );
      if (h > 2.8) {
        for (let k = 1; k <= 3; k++)
          block(
            x,
            h * k * 0.249,
            z,
            w + 0.035,
            0.028,
            d + 0.035,
            k === 3 ? 0x539eba : 0x183452,
          );
        block(x, h + 0.22, z, w * 0.29, 0.22, d * 0.26, 0x203650);
      }
    }
  }
  tower(0, 0, 1.85, 1.65, 9, "云港中心");
  tower(-6, 1, 1.65, 1.5, 5, "金融广场");
  tower(5, -3, 1.5, 1.6, 5.3, "国际会展中心");
  for (let i = -20; i <= 20; i++)
    for (let j = -21; j <= 17; j++) {
      const X = i * 3.6,
        Z = j * 3.6;
      for (let k = 0; k < 4; k++) {
        const x = X + (k % 2 ? 0.79 : -0.79),
          z = Z + (k < 2 ? 0.79 : -0.79);
        if (
          Math.abs(z - river(x)) < 3.1 ||
          landmarks.some(
            (l) => Math.abs(x - l.pos.x) < 1.66 && Math.abs(z - l.pos.z) < 1.66,
          ) ||
          rand() < 0.09
        )
          continue;
        const radius = Math.hypot(x, z);
        const h =
          0.25 +
          rand() ** 2 * (z > 5 ? 1.8 : 1.7 + 5.8 * Math.exp(-radius * 0.114));
        tower(x, z, 0.65 + rand() * 0.74, 0.7 + rand() * 0.69, h);
      }
    }
  function instances(rows, material) {
    const mesh = new T.InstancedMesh(cube, material, rows.length),
      obj = new T.Object3D();
    rows.forEach(({ x, y, z, w, h, d, color, angle }, i) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.y = angle || 0;
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      if (color !== undefined) mesh.setColorAt(i, new T.Color(color));
    });
    scene.add(mesh);
    return mesh;
  }
  const buildings = instances(blocks, glass);
  // River banks and road network
  const gold = 0xffb951,
    ice = 0x46dbff;
  for (let x = -74; x < 74; x += 0.25) {
    const z = river(x),
      a = -Math.atan(0.506 * Math.cos(0.22 * x));
    for (let s of [-1, 1]) {
      block(x, 0.04, z + s * 2.3, 0.32, 0.04, 0.06, ice, a);
      block(x, 0.04, z + s * 2.55, 0.32, 0.04, 0.045, gold, a);
    }
  }
  water(scene, time, river);
  const [center, west, east] = landmarks.map((l) =>
    l.pos.clone().add(new T.Vector3(0, -0.66, 0)),
  );
  const bridgePoint = (x) => new T.Vector3(x, 1.72, river(x) - 1.18);
  const flows = links(scene, time, mode, [
    [west, center, 2.1],
    [center, east, 2.45],
    [bridgePoint(-5.4), west, 1.9],
    [east, bridgePoint(5.4), 2.65],
    [bridgePoint(5.4), center, 2.2],
    [new T.Vector3(-16, 1, -8), west, 3.1],
    [east, new T.Vector3(15, 1, -10), 3.8],
  ]);
  const cables = [];
  const routes = [];
  for (let i = -18; i <= 18; i++) {
    const a = 3.6 * i + 1.8,
      bridge = i % 3 === 1 || i === -2;
    for (let s of [-1, 1]) {
      const x = a + s * 0.11,
        r = river(x);
      for (let sign of [-1, 1])
        block(
          x,
          0.04,
          (r + sign * 77) / 2 + sign * 1.17,
          0.037,
          0.025,
          77 - sign * r - 2.34,
          i % 3 ? 0x307ab1 : gold,
        );
      for (let k = -70; k < 70; k += 0.6)
        if (Math.abs(a - river(k)) > 2.42)
          block(
            k,
            0.045,
            a + s * 0.1,
            0.61,
            0.025,
            0.037,
            i % 2 ? gold : 0x3779a3,
          );
    }
    if (bridge) {
      const r = river(a);
      block(a, 0.16, r, 0.56, 0.21, 5.25, 0x1b4567);
      for (let s of [-1, 1]) {
        block(a + s * 0.26, 0.3, r, 0.046, 0.05, 5.3, gold);
        for (let t of [-1, 1]) {
          if (Math.abs(a) < 17)
            glow(a + s * 0.26, 1.71, r + t * 1.18, 0xffce75, 1.3, 0.95);
          block(a + s * 0.26, 0.89, r + t * 1.18, 0.068, 1.6, 0.08, 0xabeaff);
          for (let u of [-1, 1])
            for (let k = 1; k <= 5; k++) {
              cables.push(
                new T.Vector3(a + s * 0.26, 1.6, r + t * 1.18),
                new T.Vector3(a + s * 0.26, 0.28, r + t * 1.18 + u * k * 0.23),
              );
            }
        }
      }
    }
    if (Math.abs(a) < 30) routes.push({ a, bridge });
  }
  scene.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(cables),
      new T.LineBasicMaterial({ color: 0x5bbfe7 }),
    ),
  );
  instances(roads, new T.MeshBasicMaterial());
  const cars = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 1400),
    dummy = new T.Object3D();
  cars.frustumCulled = false;
  scene.add(cars);
  const traffic = Array.from({ length: cars.count }, (_, i) => {
    cars.setColorAt(i, new T.Color(i % 2 ? 0xff8034 : 0xfff3b2));
    return {
      ...routes[i % routes.length],
      dir: i % 2 ? 1 : -1,
      horiz: rand() > 0.52,
      start: rand() * 62,
      speed: 0.65 + rand() * 1.7,
    };
  });
  function animateCars(t) {
    traffic.forEach(({ a, bridge, dir, horiz, start, speed }, i) => {
      const p = dir * (((start + t * speed) % 62) - 31),
        lane = a + dir * 0.068;
      const x = horiz ? p : lane,
        z = horiz ? lane : p,
        water = Math.abs(z - river(x)) < 2.5;
      dummy.position.set(x, water ? (bridge && !horiz ? 0.32 : -2) : 0.1, z);
      const w = mode.value === 1 ? 0.56 : 0.19;
      dummy.scale.set(horiz ? w : 0.044, 0.055, horiz ? 0.044 : w);
      dummy.updateMatrix();
      cars.setMatrixAt(i, dummy.matrix);
    });
    cars.instanceMatrix.needsUpdate = true;
  }
  const names = [
    ["云港中心", "金融广场", "国际会展中心"],
    ["中央大道", "西岸路", "会展东路"],
    ["中心供电站", "西岸供电站", "东区供电站"],
  ];
  landmarks.forEach(({ index, pos }, i) => {
    const b = document.createElement("button");
    b.className = "pin";
    el.append(b);
    b.onclick = () => select(blocks[index], names[mode.value][i]);
    pins.push({ b, pos });
  });
  let visible = true;
  function layer(n) {
    mode.value = n;
    pins.forEach(({ b }, i) => (b.textContent = names[n][i]));
  }
  const ray = new T.Raycaster();
  let down;
  canvas.onpointerdown = (e) => (down = [e.clientX, e.clientY]);
  canvas.onclick = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5)
      return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      cam,
    );
    const hit = ray.intersectObject(buildings)[0];
    select(hit && blocks[hit.instanceId]);
  };
  const v = new T.Vector3(),
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = -100;
  function frame(ms) {
    requestAnimationFrame(frame);
    if (ms - last < 30) return;
    if (cruising) travel(Math.min(0.15, (ms - last) * 0.001));
    last = ms;
    time.value = reduced ? 0 : ms * 0.001;
    controls.update();
    beacons.forEach(
      (light, i) =>
        (light.material.opacity =
          i === 0
            ? 0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.cos(time.value * 4), 4)
            : 0.77 + 0.21 * Math.sin(time.value * 1.8 + i * 0.3)),
    );
    if (!reduced || ms === 0) animateCars(ms * 0.001);
    renderer.render(scene, cam);
    const placed = [];
    pins.forEach(({ b, pos }) => {
      v.copy(pos).project(cam);
      b.hidden =
        !visible ||
        Math.abs(v.z) > 1 ||
        (cruising && (v.y > 0.56 || Math.abs(v.x) > 0.43));
      if (
        cruising &&
        placed.some(
          (p) =>
            Math.abs(p.x - v.x) * el.clientWidth < 220 &&
            Math.abs(p.y - v.y) * el.clientHeight < 94,
        )
      )
        b.hidden = true;
      if (!b.hidden) placed.push({ x: v.x, y: v.y });
      b.style.left = (v.x + 1) * 50 + "%";
      b.style.top = (1 - v.y) * 50 + "%";
    });
  }
  frame(0);
  return {
    layer,
    reset,
    zoom: (s) => {
      tour(false);
      cam.position.sub(controls.target).multiplyScalar(s).add(controls.target);
    },
    orbit: () => tour(!cruising),
    flow: () => (flows.visible = !flows.visible),
    labels: () => (visible = !visible),
  };
}
