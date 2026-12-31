import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Blender (Z-up) -> glTF/Three.js (Y-up) coordinate converter
const b2t = (x, y, z) => new THREE.Vector3(x, z, -y);

// Curated camera presets from data/camera_views.csv & data/buildings.csv
const VIEWS = [
  {
    id: 'aerial_sw',
    label: '西南航拍总览',
    tag: '全景鸟瞰',
    pos: [-295, -235, 175],
    target: [-15, -5, 12],
    desc: '俯瞰郑州市第一〇七高级中学新校区全貌：西侧教学与礼堂组团、中轴明德广场、东侧田径场与生活宿舍区。'
  },
  {
    id: 'west_gate',
    label: '西主入口',
    tag: 'G01 / 校门',
    pos: [-206, -24, 6],
    target: [-132, -30, 11],
    desc: '东升路西主入口，含红光 LED 门卫室、蓝色弧形波纹人行雨棚、闸机与入口广场。'
  },
  {
    id: 'clock_plaza',
    label: '钟楼与明德广场',
    tag: 'T01 / G02 / G03',
    pos: [-154, -17.5, 4.5],
    target: [-112, -34, 11.5],
    desc: '31m 高入口标志钟楼、两节式五边形水景花坛与 4-5F 跨入口玻璃桁架连廊。'
  },
  {
    id: 'xinghan',
    label: '星汉堂礼堂',
    tag: 'B01 / 礼堂',
    pos: [-238, 62, 16],
    target: [-184, 94, 10.5],
    desc: '21.4m 高圆形锥鼓玻璃幕墙礼堂，40 道径向竖梃、金属环顶与东南入口大台阶。'
  },
  {
    id: 'track_xingyue',
    label: '田径场与星悦馆',
    tag: 'B06 / F01',
    pos: [32, -10, 8],
    target: [-62, 4, 13.5],
    desc: '东侧标准田径场、升旗台与正对运动场的星悦馆（图书馆，5F，二层通长架空外廊）。'
  },
  {
    id: 'courtyard',
    label: '教学内院与楼梯塔',
    tag: 'B02 / B03 / G04',
    pos: [-148, 42, 8],
    target: [-116, 18, 10.5],
    desc: '知行楼与启航楼围合的明新广场内院，以及 23.5m 高半透蓝灰幕墙玻璃楼梯塔。'
  },
  {
    id: 'hongyi',
    label: '弘毅馆体育馆',
    tag: 'B11 / 体育馆',
    pos: [-46, 70, 12],
    target: [-14, 120, 10.5],
    desc: '21.5m 高室内体育馆，橄榄绿与米白密排竖向百叶立面、屋顶 5 条采光天窗带。'
  },
  {
    id: 'living',
    label: '生活区与知辛堂',
    tag: 'B08 / B09 / B10',
    pos: [-95, -185, 22],
    target: [-10, -118, 11],
    desc: '知辛堂（食堂）与正心楼（男生宿舍）、蕙心楼（女生宿舍）生活组团及屋顶太阳能阵列。'
  },
  {
    id: 'aerial_ne',
    label: '东北航拍全景',
    tag: '全景鸟瞰',
    pos: [240, 200, 165],
    target: [-15, -15, 10],
    desc: '从东北方向俯瞰运动场、弘毅馆、宿舍生活区与教学主楼群的天际线层次。'
  },
  {
    id: 'top_down',
    label: '正顶视总图',
    tag: '平面总图',
    pos: [-25, -15, 420],
    target: [-25, -8, 0],
    desc: '高空正顶视角，清晰对照校园总平面建筑布局与交通流线。'
  }
];

// 3D floating landmark pins (Blender coordinates)
const PINS = [
  { name: '星汉堂', pos: [-184, 94, 24], viewId: 'xinghan' },
  { name: '知行楼', pos: [-110, 62, 24], viewId: 'courtyard' },
  { name: '启航楼', pos: [-115, 22, 24], viewId: 'courtyard' },
  { name: '星悦馆', pos: [-69, -12, 25], viewId: 'track_xingyue' },
  { name: '钟楼', pos: [-146, -54, 33], viewId: 'clock_plaza' },
  { name: '明德广场', pos: [-136, -27, 8], viewId: 'clock_plaza' },
  { name: '弘毅馆', pos: [-16, 120, 24], viewId: 'hongyi' },
  { name: '知辛堂', pos: [-90, -148, 15], viewId: 'living' },
  { name: '蕙心楼', pos: [-4, -108, 25], viewId: 'living' },
  { name: '正心楼', pos: [86, -108, 25], viewId: 'living' }
];

const LIGHTING_PRESETS = {
  noon: {
    skyTop: 0x3b82f6,
    skyBottom: 0xdbeafe,
    fogColor: 0xcfe3f8,
    sunColor: 0xfff8eb,
    sunIntensity: 2.6,
    sunPos: [180, 260, 140],
    hemiSky: 0xdbeafe,
    hemiGround: 0x6b7280,
    hemiIntensity: 0.95,
    exposure: 1.05
  },
  sunset: {
    skyTop: 0x1e3a5f,
    skyBottom: 0xfdba74,
    fogColor: 0xe6b58f,
    sunColor: 0xffa75e,
    sunIntensity: 2.8,
    sunPos: [-260, 85, 160],
    hemiSky: 0xfed7aa,
    hemiGround: 0x475569,
    hemiIntensity: 0.75,
    exposure: 1.0
  },
  morning: {
    skyTop: 0x60a5fa,
    skyBottom: 0xf0f9ff,
    fogColor: 0xdbeafe,
    sunColor: 0xfff2dc,
    sunIntensity: 2.1,
    sunPos: [250, 120, -140],
    hemiSky: 0xe0f2fe,
    hemiGround: 0x64748b,
    hemiIntensity: 1.05,
    exposure: 1.08
  }
};

// Scene Setup
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xcfe3f8, 0.00075);

// Procedural Sky Dome
const skyGeo = new THREE.SphereGeometry(1800, 32, 20);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x3b82f6) },
    bottomColor: { value: new THREE.Color(0xdbeafe) },
    offset: { value: 30 },
    exponent: { value: 0.65 }
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    uniform float offset;
    uniform float exponent;
    varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
      gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
    }
  `
});
const skyDome = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyDome);

// Subtle Environment Reflections
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

// Camera & Controls
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 3500);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 8;
controls.maxDistance = 850;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.45;

// Lights
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x6b7280, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff8eb, 2.6);
sunLight.position.set(180, 260, 140);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 900;
const d = 280;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Ground Plane extension (seamless horizon)
const groundMesh = new THREE.Mesh(
  new THREE.CircleGeometry(1500, 48),
  new THREE.MeshStandardMaterial({ color: 0x9aa59d, roughness: 0.95, metalness: 0.0 })
);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.y = -0.35;
groundMesh.receiveShadow = true;
scene.add(groundMesh);

function applyLighting(key) {
  const p = LIGHTING_PRESETS[key];
  if (!p) return;
  skyMat.uniforms.topColor.value.setHex(p.skyTop);
  skyMat.uniforms.bottomColor.value.setHex(p.skyBottom);
  scene.fog.color.setHex(p.fogColor);
  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.position.set(...p.sunPos);
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;
  renderer.toneMappingExposure = p.exposure;
}
applyLighting('noon');

// Camera Fly-To Animation
let flyAnim = null;
function flyToView(view, instant = false) {
  const targetPos = b2t(...view.pos);
  const targetLook = b2t(...view.target);

  document.querySelectorAll('.view-chip').forEach((el) => {
    el.classList.toggle('active', el.dataset.id === view.id);
  });
  document.getElementById('info-tag').textContent = view.tag;
  document.getElementById('info-title').textContent = view.label;
  document.getElementById('info-desc').textContent = view.desc;

  if (instant) {
    camera.position.copy(targetPos);
    controls.target.copy(targetLook);
    controls.update();
    flyAnim = null;
    return;
  }

  flyAnim = {
    startPos: camera.position.clone(),
    endPos: targetPos,
    startTarget: controls.target.clone(),
    endTarget: targetLook,
    t: 0,
    duration: 1.15
  };
}

flyToView(VIEWS[0], true);

// Build UI View Buttons
const viewsList = document.getElementById('views-list');
VIEWS.forEach((v, idx) => {
  const btn = document.createElement('button');
  btn.className = 'view-chip' + (idx === 0 ? ' active' : '');
  btn.dataset.id = v.id;
  btn.textContent = v.label;
  btn.addEventListener('click', () => flyToView(v));
  viewsList.appendChild(btn);
});

// Build 3D Pins
const pinsLayer = document.getElementById('pins-layer');
let showPins = true;
const pinObjects = PINS.map((pin) => {
  const el = document.createElement('button');
  el.className = 'pin';
  el.textContent = pin.name;
  el.addEventListener('click', () => {
    const v = VIEWS.find((item) => item.id === pin.viewId);
    if (v) flyToView(v);
  });
  pinsLayer.appendChild(el);
  return { el, worldPos: b2t(...pin.pos) };
});

// Lighting Switcher
document.querySelectorAll('#lighting-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#lighting-group .seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    applyLighting(btn.dataset.light);
  });
});

// Quick Actions
const btnPins = document.getElementById('btn-pins');
btnPins.addEventListener('click', () => {
  showPins = !showPins;
  btnPins.classList.toggle('active', showPins);
  pinsLayer.style.display = showPins ? 'block' : 'none';
});

const btnOrbit = document.getElementById('btn-orbit');
btnOrbit.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  btnOrbit.classList.toggle('active', controls.autoRotate);
});

document.getElementById('btn-reset').addEventListener('click', () => flyToView(VIEWS[0]));

// Panel Collapse
const panel = document.getElementById('panel');
const btnOpenPanel = document.getElementById('btn-open-panel');
document.getElementById('btn-toggle-panel').addEventListener('click', () => {
  panel.classList.add('collapsed');
  btnOpenPanel.classList.remove('hidden');
});
btnOpenPanel.addEventListener('click', () => {
  panel.classList.remove('collapsed');
  btnOpenPanel.classList.add('hidden');
});

// WASD Roaming
const keys = new Set();
window.addEventListener('keydown', (e) => keys.add(e.code));
window.addEventListener('keyup', (e) => keys.delete(e.code));
controls.addEventListener('start', () => { flyAnim = null; });

// Load Draco GLB Model
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const loaderOverlay = document.getElementById('loader');

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('./vendor/draco/');

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

gltfLoader.load(
  './models/zz107_campus.glb',
  (gltf) => {
    const root = gltf.scene;
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    scene.add(root);
    progressBar.style.width = '100%';
    progressText.textContent = '加载完成，进入 3D 校园...';
    setTimeout(() => loaderOverlay.classList.add('fade-out'), 260);
  },
  (xhr) => {
    if (xhr.total > 0) {
      const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
      const loadedMB = (xhr.loaded / 1048576).toFixed(1);
      const totalMB = (xhr.total / 1048576).toFixed(1);
      progressBar.style.width = `${pct}%`;
      progressText.textContent = `正在加载校园模型 ${loadedMB} / ${totalMB} MB (${pct}%)`;
    }
  },
  (err) => {
    console.error('Model load failed:', err);
    progressText.textContent = '模型加载失败，请刷新页面重试。';
  }
);

// Resize Handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation Loop
const clock = new THREE.Clock();
const tmpVec = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (flyAnim) {
    flyAnim.t += dt / flyAnim.duration;
    const k = Math.min(1, flyAnim.t);
    const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(flyAnim.startPos, flyAnim.endPos, ease);
    controls.target.lerpVectors(flyAnim.startTarget, flyAnim.endTarget, ease);
    if (k >= 1) flyAnim = null;
  }

  // WASD movement scaled by camera height
  if (keys.size > 0) {
    const speed = Math.max(15, camera.position.y * 0.65) * dt;
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, camera.up).normalize();

    const move = new THREE.Vector3();
    if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(forward);
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(forward);
    if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed);
      camera.position.add(move);
      controls.target.add(move);
      flyAnim = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);

  // Project 3D Landmark Pins
  if (showPins) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const pin of pinObjects) {
      tmpVec.copy(pin.worldPos).project(camera);
      const visible = tmpVec.z < 1 && tmpVec.x >= -1.05 && tmpVec.x <= 1.05 && tmpVec.y >= -1.05 && tmpVec.y <= 1.05;
      if (visible) {
        const x = (tmpVec.x * 0.5 + 0.5) * w;
        const y = (-tmpVec.y * 0.5 + 0.5) * h;
        pin.el.style.display = 'flex';
        pin.el.style.left = `${x}px`;
        pin.el.style.top = `${y}px`;
      } else {
        pin.el.style.display = 'none';
      }
    }
  }
}
animate();
