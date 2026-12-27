import * as THREE from 'three';
import { buildMorandiFidgetCube, MORANDI_THEMES } from './cube-builder.js';
import { audioHaptics } from './audio-haptics.js';

const FACE_INFO = [
  { name: '机械按键', tip: '点击 5 颗按键 · 感受清脆回弹', quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, -0.22, 0)) },
  { name: '跷跷板开关', tip: '点击或轻拨 · 啪嗒切换开关', quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.16, 0.16, 0)) },
  { name: '阻尼波轮', tip: '上下滑动滚轮 · 感受棘轮阻尼', quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, -Math.PI / 2 - 0.18, 0)) },
  { name: '360°摇杆', tip: '按住摇杆任意推拉 · 松手回弹', quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, Math.PI / 2 + 0.18, 0)) },
  { name: '刻度转盘', tip: '画圈或滑动旋转 · 逐格滴答反馈', quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, Math.PI - 0.2, 0)) },
  { name: '呼吸气囊', tip: '长按气囊蓄力 · 松手释放微光', quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.16, -0.16, 0)) },
];

// 6 个面在局部坐标系下的法向量，用来自动识别当前朝向镜头的面
const FACE_NORMALS = [
  new THREE.Vector3(0, 0, 1),   // 0: 按键
  new THREE.Vector3(0, 1, 0),   // 1: 开关
  new THREE.Vector3(1, 0, 0),   // 2: 波轮
  new THREE.Vector3(-1, 0, 0),  // 3: 摇杆
  new THREE.Vector3(0, 0, -1),  // 4: 转盘
  new THREE.Vector3(0, -1, 0),  // 5: 气囊
];

// ===== DOM 引用 =====
const canvas = document.getElementById('stage');
const roundLabel = document.getElementById('roundLabel');
const totalLabel = document.getElementById('totalLabel');
const progressFill = document.getElementById('progressFill');
const progressPill = document.getElementById('progressPill');
const faceCaption = document.getElementById('faceCaption');
const hintToast = document.getElementById('hintToast');
const clearBanner = document.getElementById('clearBanner');
const soundBtn = document.getElementById('soundBtn');
const vibeBtn = document.getElementById('vibeBtn');
const themeBtn = document.getElementById('themeBtn');
const faceButtons = Array.from(document.querySelectorAll('.face-btn'));

// ===== 状态与持久化 =====
const STORAGE_KEY = 'morandi_fidget_cube_v1';
let state = {
  totalCount: 0,
  roundCount: 0,
  roundGoal: 30,
  themeIndex: 0,
};
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved && typeof saved.totalCount === 'number') {
    state = { ...state, ...saved };
  }
} catch (_) {}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

// ===== Three.js 场景搭建 =====
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
camera.position.set(0, 0.1, 6.4);

// 光遇/风之旅人感：柔和天光 + 暖阳主光 + 边缘背光
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x9aa3ad, 1.15);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.1);
keyLight.position.set(3.5, 5.2, 4.5);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xdce8f5, 0.55);
rimLight.position.set(-4.0, -2.0, -3.5);
scene.add(rimLight);

// 柔和悬浮容器（负责轻微呼吸悬浮）
const floatGroup = new THREE.Group();
scene.add(floatGroup);

// 构建莫兰迪六面魔方
const cube = buildMorandiFidgetCube(state.themeIndex);
cube.root.quaternion.copy(FACE_INFO[0].quat);
floatGroup.add(cube.root);

// 氛围漂浮微粒（光遇治愈感）
const ambientCount = 46;
const ambPos = new Float32Array(ambientCount * 3);
for (let i = 0; i < ambientCount; i++) {
  ambPos[i * 3] = (Math.random() - 0.5) * 7.5;
  ambPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
  ambPos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1.5;
}
const ambGeo = new THREE.BufferGeometry();
ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
const ambMat = new THREE.PointsMaterial({
  color: MORANDI_THEMES[state.themeIndex].particle,
  size: 0.085,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
});
const ambientParticles = new THREE.Points(ambGeo, ambMat);
scene.add(ambientParticles);

// 爆发粒子池（压力清零 & 气囊释放）
const bursts = [];
const burstGeo = new THREE.SphereGeometry(0.055, 8, 8);
function spawnBurst(count = 20, origin = new THREE.Vector3(0, 0, 0), speedScale = 1) {
  const theme = MORANDI_THEMES[state.themeIndex];
  const palette = [theme.glow, theme.ochre, theme.rose, theme.sage, theme.slate];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: palette[i % palette.length],
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const m = new THREE.Mesh(burstGeo, mat);
    m.position.copy(origin);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const spd = (1.1 + Math.random() * 1.9) * speedScale;
    const vel = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * spd,
      Math.sin(phi) * Math.sin(theta) * spd,
      Math.cos(phi) * spd
    );
    scene.add(m);
    bursts.push({ mesh: m, mat, vel, life: 1.0 });
  }
}

// ===== 主题与 HUD 同步 =====
function applyVisualTheme(idx) {
  const t = MORANDI_THEMES[idx];
  document.documentElement.style.setProperty('--bg-top', t.bgTop);
  document.documentElement.style.setProperty('--bg-mid', t.bgMid);
  document.documentElement.style.setProperty('--bg-bot', t.bgBot);
  ambMat.color.setHex(t.particle);
  cube.applyTheme(idx);
}

let clearBannerTimer = null;
function addRelief(amount = 1) {
  state.totalCount += amount;
  state.roundCount += amount;
  if (state.roundCount >= state.roundGoal) {
    state.roundCount -= state.roundGoal;
    audioHaptics.playClearCelebration();
    spawnBurst(28, new THREE.Vector3(0, 0, 0.2), 1.35);
    clearBanner.classList.add('show');
    clearTimeout(clearBannerTimer);
    clearBannerTimer = setTimeout(() => clearBanner.classList.remove('show'), 2100);
  }
  updateHud(true);
  saveState();
}

function updateHud(pulse = false) {
  roundLabel.textContent = `解压值 ${state.roundCount} / ${state.roundGoal}`;
  totalLabel.textContent = `累计 ${state.totalCount}`;
  const pct = Math.min(100, (state.roundCount / state.roundGoal) * 100);
  progressFill.style.width = `${pct}%`;
  if (pulse) {
    progressPill.classList.remove('pulse');
    void progressPill.offsetWidth;
    progressPill.classList.add('pulse');
    setTimeout(() => progressPill.classList.remove('pulse'), 180);
  }
}

let activeFaceIndex = 0;
function updateActiveFaceUI(idx) {
  if (idx === activeFaceIndex) return;
  activeFaceIndex = idx;
  faceCaption.textContent = `${FACE_INFO[idx].name} · ${FACE_INFO[idx].tip.split(' · ')[0]}`;
  faceButtons.forEach((btn, i) => btn.classList.toggle('active', i === idx));
}

// 检测当前最正对镜头的面
const tmpVec = new THREE.Vector3();
function detectFrontFace() {
  let bestIdx = 0;
  let bestDot = -Infinity;
  for (let i = 0; i < 6; i++) {
    tmpVec.copy(FACE_NORMALS[i]).applyQuaternion(cube.root.quaternion);
    if (tmpVec.z > bestDot) {
      bestDot = tmpVec.z;
      bestIdx = i;
    }
  }
  updateActiveFaceUI(bestIdx);
}

// ===== 窗口自适应 =====
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 横竖屏自适应拉远，保证魔方居中留白舒适、四周方便拖动旋转
  camera.position.z = w / h < 0.75 ? 8.6 : 6.2;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
applyVisualTheme(state.themeIndex);
updateHud(false);

// ===== 交互状态机（小部件优先，空白/边缘 360° 自由旋转） =====
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

let mode = 'idle'; // 'idle' | 'rotate' | 'wheel' | 'joystick' | 'dial' | 'bladder'
let activePointerId = null;
let lastX = 0;
let lastY = 0;
let activeWidgetIdx = -1;
let dialPrevAngle = 0;
let hasRotatedOnce = false;

// 旋转惯性与平滑切面目标
let rotVelX = 0;
let rotVelY = 0;
let targetQuat = null;

function getNDC(e) {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  return pointerNDC;
}

function rotateCubeByDelta(dx, dy) {
  const speed = 0.0072;
  const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * speed);
  const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * speed);
  cube.root.quaternion.premultiply(qY).premultiply(qX).normalize();
}

canvas.addEventListener('pointerdown', (e) => {
  if (activePointerId !== null) return;
  activePointerId = e.pointerId;
  canvas.setPointerCapture?.(e.pointerId);
  lastX = e.clientX;
  lastY = e.clientY;
  targetQuat = null;
  rotVelX = 0;
  rotVelY = 0;

  audioHaptics.ensureAudio();

  raycaster.setFromCamera(getNDC(e), camera);
  const hits = raycaster.intersectObjects(cube.interactables, false);

  if (hits.length > 0) {
    const hit = hits[0];
    const { type, index } = hit.object.userData;

    if (type === 'key') {
      const k = cube.widgets.keys[index];
      k.targetPress = 1;
      k.ripple = 1;
      audioHaptics.playKeyClick(index);
      addRelief(1);
      mode = 'key';
      activeWidgetIdx = index;
      return;
    }

    if (type === 'rocker') {
      const r = cube.widgets.rocker;
      r.isOn = !r.isOn;
      r.targetAngle = r.isOn ? 0.26 : -0.26;
      r.ledDot.material.color.setHex(
        r.isOn ? MORANDI_THEMES[state.themeIndex].glow : MORANDI_THEMES[state.themeIndex].recess
      );
      audioHaptics.playSwitchToggle(r.isOn);
      addRelief(1);
      mode = 'rocker';
      return;
    }

    if (type === 'wheel') {
      mode = 'wheel';
      activeWidgetIdx = index;
      // 轻点也能拨动一小格
      cube.widgets.wheels[index].velocity += 0.22;
      return;
    }

    if (type === 'joystick') {
      mode = 'joystick';
      cube.widgets.joystick.dragging = true;
      audioHaptics.playJoystickPop(false);
      return;
    }

    if (type === 'dial') {
      mode = 'dial';
      const rect = canvas.getBoundingClientRect();
      dialPrevAngle = Math.atan2(e.clientY - rect.height / 2, e.clientX - rect.width / 2);
      return;
    }

    if (type === 'bladder') {
      mode = 'bladder';
      cube.widgets.bladder.holding = true;
      audioHaptics.startBreathHold();
      return;
    }
  }

  // 没点到互动部件则进入 360° 旋转模式
  mode = 'rotate';
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointerId) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;

  if (mode === 'rotate') {
    rotateCubeByDelta(dx, dy);
    rotVelX = dx;
    rotVelY = dy;
    if (!hasRotatedOnce && (Math.abs(dx) + Math.abs(dy) > 6)) {
      hasRotatedOnce = true;
      hintToast.style.opacity = '0';
    }
    return;
  }

  if (mode === 'wheel' && activeWidgetIdx >= 0) {
    const w = cube.widgets.wheels[activeWidgetIdx];
    w.velocity = dy * 0.032;
    w.angle += dy * 0.028;
    return;
  }

  if (mode === 'joystick') {
    const j = cube.widgets.joystick;
    j.targetX = THREE.MathUtils.clamp(j.targetX + dy * 0.012, -0.55, 0.55);
    j.targetY = THREE.MathUtils.clamp(j.targetY + dx * 0.012, -0.55, 0.55);
    return;
  }

  if (mode === 'dial') {
    const rect = canvas.getBoundingClientRect();
    const ang = Math.atan2(e.clientY - rect.height / 2, e.clientX - rect.width / 2);
    let delta = ang - dialPrevAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dialPrevAngle = ang;
    // 同时支持画圈与线性划动
    const stepDelta = Math.abs(delta) > 0.002 ? -delta * 1.15 : (dx - dy) * 0.015;
    cube.widgets.dial.angle += stepDelta;
    cube.widgets.dial.velocity = stepDelta * 0.45;
  }
});

function endPointer(e) {
  if (e.pointerId !== activePointerId) return;
  activePointerId = null;

  if (mode === 'key' && activeWidgetIdx >= 0) {
    cube.widgets.keys[activeWidgetIdx].targetPress = 0;
  } else if (mode === 'joystick') {
    const j = cube.widgets.joystick;
    j.dragging = false;
    j.targetX = 0;
    j.targetY = 0;
    audioHaptics.playJoystickPop(true);
    addRelief(1);
  } else if (mode === 'bladder') {
    const b = cube.widgets.bladder;
    const charge = b.charge;
    b.holding = false;
    audioHaptics.stopBreathHold(true, charge);
    const pts = charge > 0.45 ? 3 : 1;
    addRelief(pts);
    spawnBurst(charge > 0.45 ? 18 : 8, new THREE.Vector3(0, 0, 0.6), 0.9);
  }

  mode = 'idle';
  activeWidgetIdx = -1;
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

// ===== 底部按钮与工具栏事件 =====
faceButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.face);
    targetQuat = FACE_INFO[idx].quat.clone();
    rotVelX = 0;
    rotVelY = 0;
    audioHaptics.vibrate(10);
    updateActiveFaceUI(idx);
  });
});

themeBtn.addEventListener('click', () => {
  state.themeIndex = (state.themeIndex + 1) % MORANDI_THEMES.length;
  applyVisualTheme(state.themeIndex);
  audioHaptics.playSoftChime([523.25, 659.25], 0.05);
  audioHaptics.vibrate(12);
  hintToast.textContent = `已切换主题 · ${MORANDI_THEMES[state.themeIndex].name}`;
  hintToast.style.opacity = '0.9';
  setTimeout(() => { hintToast.style.opacity = '0'; }, 1800);
  saveState();
});

soundBtn.addEventListener('click', () => {
  audioHaptics.soundEnabled = !audioHaptics.soundEnabled;
  soundBtn.textContent = audioHaptics.soundEnabled ? '🔊' : '🔇';
  soundBtn.classList.toggle('off', !audioHaptics.soundEnabled);
  if (audioHaptics.soundEnabled) audioHaptics.playKeyClick(2);
});

vibeBtn.addEventListener('click', () => {
  audioHaptics.vibeEnabled = !audioHaptics.vibeEnabled;
  vibeBtn.classList.toggle('off', !audioHaptics.vibeEnabled);
  if (audioHaptics.vibeEnabled) audioHaptics.vibrate(18);
});

// ===== 主动画循环 =====
let prevTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;

  // 1. 轻柔呼吸悬浮
  floatGroup.position.y = Math.sin(now * 0.0014) * 0.065;

  // 2. 魔方旋转惯性或切面平滑插值
  if (targetQuat) {
    cube.root.quaternion.slerp(targetQuat, Math.min(1, dt * 8.5));
    if (cube.root.quaternion.angleTo(targetQuat) < 0.008) {
      cube.root.quaternion.copy(targetQuat);
      targetQuat = null;
    }
  } else if (mode === 'idle' && (Math.abs(rotVelX) > 0.05 || Math.abs(rotVelY) > 0.05)) {
    rotateCubeByDelta(rotVelX, rotVelY);
    const damp = Math.pow(0.06, dt);
    rotVelX *= damp;
    rotVelY *= damp;
  }
  detectFrontFace();

  // 3. 更新机械按键动画
  cube.widgets.keys.forEach((k) => {
    k.press += (k.targetPress - k.press) * Math.min(1, dt * 26);
    k.mesh.position.z = k.restZ - k.press * 0.055;
    if (k.ripple > 0) {
      k.ripple = Math.max(0, k.ripple - dt * 2.8);
      const s = 1 + (1 - k.ripple) * 1.1;
      k.ring.scale.set(s, s, 1);
      k.ringMat.opacity = k.ripple * 0.65;
    }
  });

  // 4. 更新跷跷板开关
  const r = cube.widgets.rocker;
  r.angle += (r.targetAngle - r.angle) * Math.min(1, dt * 20);
  r.pivot.rotation.y = r.angle;

  // 5. 更新阻尼波轮与棘轮触发
  cube.widgets.wheels.forEach((w, idx) => {
    if (mode !== 'wheel' || activeWidgetIdx !== idx) {
      w.angle += w.velocity;
      w.velocity *= Math.pow(0.03, dt);
    }
    w.group.rotation.x = w.angle;
    const step = Math.floor(w.angle / (Math.PI / 8));
    if (step !== w.lastStep) {
      w.lastStep = step;
      audioHaptics.playWheelTick(idx);
      addRelief(1);
    }
  });

  // 6. 更新 360° 摇杆弹簧回弹
  const j = cube.widgets.joystick;
  const jSpeed = j.dragging ? 22 : 14;
  j.tiltX += (j.targetX - j.tiltX) * Math.min(1, dt * jSpeed);
  j.tiltY += (j.targetY - j.tiltY) * Math.min(1, dt * jSpeed);
  j.pivot.rotation.x = j.tiltX;
  j.pivot.rotation.y = j.tiltY;

  // 7. 更新刻度转盘与逐格滴答
  const d = cube.widgets.dial;
  if (mode !== 'dial') {
    d.angle += d.velocity;
    d.velocity *= Math.pow(0.04, dt);
  }
  d.group.rotation.z = d.angle;
  const dialStep = Math.floor(d.angle / (Math.PI / 6));
  if (dialStep !== d.lastStep) {
    d.lastStep = dialStep;
    audioHaptics.playDialTick(Math.abs(dialStep));
    addRelief(1);
  }

  // 8. 更新呼吸气囊蓄力与柔和光晕
  const b = cube.widgets.bladder;
  if (b.holding) {
    b.charge = Math.min(1, b.charge + dt * 0.65);
  } else {
    b.charge = Math.max(0, b.charge - dt * 2.2);
  }
  const breathScale = 1 + b.charge * 0.24 + Math.sin(now * 0.003) * 0.02;
  b.mesh.scale.set(breathScale, 0.72 + b.charge * 0.34, breathScale);
  b.mesh.material.emissiveIntensity = 0.16 + b.charge * 0.65;
  b.halo.scale.setScalar(1 + b.charge * 0.42);
  b.haloMat.opacity = 0.16 + b.charge * 0.55;

  // 9. 背景漂浮微粒缓慢上升
  const posAttr = ambGeo.attributes.position;
  for (let i = 0; i < ambientCount; i++) {
    let y = posAttr.getY(i) + dt * 0.14;
    if (y > 5.0) y = -5.0;
    posAttr.setY(i, y);
  }
  posAttr.needsUpdate = true;

  // 10. 爆发粒子衰减
  for (let i = bursts.length - 1; i >= 0; i--) {
    const p = bursts[i];
    p.life -= dt * 1.1;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mat.dispose();
      bursts.splice(i, 1);
      continue;
    }
    p.mesh.position.addScaledVector(p.vel, dt);
    p.vel.multiplyScalar(Math.pow(0.25, dt));
    p.mat.opacity = p.life;
    p.mesh.scale.setScalar(0.5 + p.life * 0.8);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
