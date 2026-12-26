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
  controls.autoRotateSpeed = 0.65;
  function reset() {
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
  const glass = new T.ShaderMaterial({
    uniforms: { mode },
    vertexShader: `
 varying vec3 p,n,size,world;
 varying float id;
 void main(){
 p=position;n=normal;
 size=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
 world=(instanceMatrix*vec4(position,1.)).xyz;
 id=instanceMatrix[3].x*37.+instanceMatrix[3].z*13.;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
    fragmentShader: `
 varying vec3 p,n,size,world;
 varying float id;
 uniform float mode;
 float hash(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*4375.5453);}
 void main(){
 float side=abs(n.x);
 vec2 q=vec2(side>.5?p.z:p.x,p.y)+.5;
 vec2 dim=vec2(side>.5?size.z:size.x,size.y);
 vec2 uv=q*max(vec2(2.),floor(dim*vec2(10.,7.)));
 float type=fract(id*.347);
 float light=hash(floor(uv)+id);
 float big=step(4.,size.y);
 vec3 neon=mix(vec3(.12,.54,1.),vec3(.22,1.,1.),type);
 if(mode==2.) neon=mix(vec3(.13,.93,.74),vec3(1.,.52,.14),step(.77,type));
 vec3 c=vec3(.025,.102,.21)+neon*(.05+.1*q.y)*(.4+type);
 vec2 cell=fract(uv);
 float lit=step(.54+type*.3,light)*step(.28,cell.x)*step(.43,cell.y);
 c+=mix(neon,vec3(1.,.75,.41),step(.942,light)*step(type,.6))*lit*(.35+.6*light);
 c+=neon*(step(.94,cell.y)*.22+big*step(.9,cell.x)*.22);
 c*=1.-side*.37;
 float border=min(q.x,1.-q.x)*dim.x;
 c+=neon*(.25+.56*big)*max(1.-smoothstep(.003,.024,border),step(size.y-.045,q.y*size.y));
 c+=neon*big*pow(q.y,10.)*.44;
 if(abs(n.y)>.5){
 float edge=min((.5-abs(p.x))*size.x,(.5-abs(p.z))*size.z);
 c=vec3(.048,.16,.29)+neon*(.08+(.3+.6*big)*(1.-smoothstep(.005,.035,edge)));
 }
 if(mode==1.) c*=.47;
 float dist=distance(cameraPosition,world);
 gl_FragColor=vec4(mix(c,vec3(.043,.149,.29),smoothstep(29.,73.,dist)),1.);
 }`,
  });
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
    if (h > 2 && Math.hypot(x, z) < 29)
      block(x, h + 0.08, z, w * 0.52, 0.16, d * 0.54, 0x164465);
    if (name) {
      let top = h;
      for (let i = 1; i <= 3; i++) {
        const s = 1 - i * 0.21;
        block(x, top + 0.19, z, w * s, 0.38, d * s, 0x10568e);
        top += 0.38;
        block(x, top, z, w * s + 0.03, 0.055, d * s + 0.03, 0x80ffff);
      }
      block(x, top + 0.5, z, 0.04, 1, 0.04, 0x8befff);
      glow(x, top + 0.1, z, 0x20dfff, 5, 0.56);
      landmarks.push({ index, pos: new T.Vector3(x, top + 0.65, z) });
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
    block(x, 0, z, 0.27, 0.04, 4.55, 0x083364);
    for (let s of [-1, 1]) {
      block(x, 0.04, z + s * 2.3, 0.32, 0.04, 0.08, ice, a);
      block(x, 0.04, z + s * 2.55, 0.32, 0.04, 0.05, gold, a);
      for (let i = 0; i < 4; i++)
        block(
          x,
          0.03,
          z + rand() * 4.4 - 2.2,
          rand() * 0.35,
          0.005,
          0.018,
          rand() > 0.9 ? 0x3586ac : 0x104778,
        );
    }
  }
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
    last = ms;
    controls.update();
    if (!reduced || ms === 0) animateCars(ms * 0.001);
    renderer.render(scene, cam);
    pins.forEach(({ b, pos }) => {
      v.copy(pos).project(cam);
      b.hidden = !visible || Math.abs(v.z) > 1;
      b.style.left = (v.x + 1) * 50 + "%";
      b.style.top = (1 - v.y) * 50 + "%";
    });
  }
  frame(0);
  return {
    layer,
    reset,
    zoom: (s) =>
      cam.position.sub(controls.target).multiplyScalar(s).add(controls.target),
    orbit: () => (controls.autoRotate = !controls.autoRotate),
    labels: () => (visible = !visible),
  };
}
