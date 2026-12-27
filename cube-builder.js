import * as THREE from 'three';

// 莫兰迪主题配色库（低饱和度、高级灰调、三渲二柔光）
export const MORANDI_THEMES = [
  {
    name: '晨雾燕麦',
    bgTop: '#b8c4cc',
    bgMid: '#d7d2c8',
    bgBot: '#e6d7c3',
    body: 0xf0e8dc,
    recess: 0xddd3c5,
    outline: 0x8f8275,
    sage: 0x9eb2a1,
    rose: 0xcba09c,
    slate: 0x93a8b8,
    ochre: 0xd8b98c,
    mauve: 0xb19fab,
    glow: 0xfff2d6,
    particle: 0xfff6e5,
  },
  {
    name: '暮色风旅',
    bgTop: '#9c92a3',
    bgMid: '#cbb7aa',
    bgBot: '#e5ccb3',
    body: 0xefe3d4,
    recess: 0xd9c6b4,
    outline: 0x857268,
    sage: 0xa4ae99,
    rose: 0xc9938c,
    slate: 0x8d9bab,
    ochre: 0xd9ae7c,
    mauve: 0xa892a8,
    glow: 0xffe8c2,
    particle: 0xfff0d4,
  },
  {
    name: '静谧苔原',
    bgTop: '#a9bab4',
    bgMid: '#cdd6ce',
    bgBot: '#e2e0d4',
    body: 0xedf0e8,
    recess: 0xd6dcd1,
    outline: 0x76827a,
    sage: 0x8ea896,
    rose: 0xc4a29e,
    slate: 0x8da5ae,
    ochre: 0xcfc097,
    mauve: 0xa49ead,
    glow: 0xf4ffe8,
    particle: 0xf7fff0,
  },
  {
    name: '晚霞云海',
    bgTop: '#b7a6b3',
    bgMid: '#d6bec0',
    bgBot: '#ead5c5',
    body: 0xf3ebe6,
    recess: 0xdfd2cb,
    outline: 0x8d7b7c,
    sage: 0x9fb0a5,
    rose: 0xd19c9b,
    slate: 0x9aa9bd,
    ochre: 0xddb996,
    mauve: 0xb89cb0,
    glow: 0xffeedd,
    particle: 0xfff3e8,
  },
];

// 生成柔和 4 阶三渲二色阶贴图（类似光遇/风之旅人的柔粉过渡，不生硬）
function createSoftToonGradient() {
  const data = new Uint8Array([
    158, 158, 158, 255,
    196, 196, 196, 255,
    228, 228, 228, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

// 构建温润圆角立方体几何（无尖锐棱角）
function createRoundedBoxGeometry(size, radius, segments = 4) {
  const geo = new THREE.BoxGeometry(size, size, size, segments * 2, segments * 2, segments * 2);
  const pos = geo.attributes.position;
  const half = size / 2;
  const inner = half - radius;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(
      THREE.MathUtils.clamp(v.x, -inner, inner),
      THREE.MathUtils.clamp(v.y, -inner, inner),
      THREE.MathUtils.clamp(v.z, -inner, inner)
    );
    const diff = v.clone().sub(c);
    if (diff.lengthSq() > 0.00001) {
      diff.normalize().multiplyScalar(radius);
      v.copy(c).add(diff);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// 圆角薄片/按键几何
function createRoundedPlate(width, height, depth, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - 0.03),
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export function buildMorandiFidgetCube(themeIndex = 0) {
  const theme = MORANDI_THEMES[themeIndex];
  const gradientMap = createSoftToonGradient();

  const mats = {
    body: new THREE.MeshToonMaterial({ color: theme.body, gradientMap }),
    recess: new THREE.MeshToonMaterial({ color: theme.recess, gradientMap }),
    outline: new THREE.MeshBasicMaterial({ color: theme.outline, side: THREE.BackSide, transparent: true, opacity: 0.36 }),
    sage: new THREE.MeshToonMaterial({ color: theme.sage, gradientMap }),
    rose: new THREE.MeshToonMaterial({ color: theme.rose, gradientMap }),
    slate: new THREE.MeshToonMaterial({ color: theme.slate, gradientMap }),
    ochre: new THREE.MeshToonMaterial({ color: theme.ochre, gradientMap }),
    mauve: new THREE.MeshToonMaterial({ color: theme.mauve, gradientMap }),
    ledOff: new THREE.MeshBasicMaterial({ color: theme.recess }),
    ledOn: new THREE.MeshBasicMaterial({ color: theme.glow }),
    bladder: new THREE.MeshToonMaterial({
      color: theme.mauve,
      emissive: new THREE.Color(theme.ochre),
      emissiveIntensity: 0.18,
      gradientMap,
      transparent: true,
      opacity: 0.9,
    }),
  };

  const root = new THREE.Group();
  const SIZE = 2.0;
  const HALF = SIZE / 2;

  // 立方体主体 + 三渲二极细柔和描边
  const bodyGeo = createRoundedBoxGeometry(SIZE, 0.28, 5);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.body);
  bodyMesh.userData = { type: 'body' };
  root.add(bodyMesh);

  const outlineMesh = new THREE.Mesh(bodyGeo, mats.outline);
  outlineMesh.scale.setScalar(1.022);
  root.add(outlineMesh);

  const interactables = [];
  const widgets = {
    keys: [],
    rocker: null,
    wheels: [],
    joystick: null,
    dial: null,
    bladder: null,
  };

  // 工具：把每个面的局部组 (+Z 朝外) 定位到 6 个面之一
  function createFaceAnchor(rotX, rotY) {
    const anchor = new THREE.Group();
    anchor.rotation.set(rotX, rotY, 0);
    const surface = new THREE.Group();
    surface.position.z = HALF + 0.005;
    anchor.add(surface);
    root.add(anchor);
    return surface;
  }

  // =========================================================
  // 面 0 (+Z): 机械按键 (5 颗十字布局)
  // =========================================================
  {
    const face = createFaceAnchor(0, 0);
    const keySpecs = [
      { x: 0, y: 0.46, mat: mats.rose, idx: 0 },
      { x: 0, y: -0.46, mat: mats.mauve, idx: 1 },
      { x: -0.46, y: 0, mat: mats.sage, idx: 2 },
      { x: 0.46, y: 0, mat: mats.slate, idx: 3 },
      { x: 0, y: 0, mat: mats.ochre, idx: 4 },
    ];
    const plateGeo = createRoundedPlate(0.36, 0.36, 0.14, 0.09);
    const socketGeo = createRoundedPlate(0.41, 0.41, 0.04, 0.1);
    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 32);

    keySpecs.forEach((spec) => {
      const socket = new THREE.Mesh(socketGeo, mats.recess);
      socket.position.set(spec.x, spec.y, -0.01);
      face.add(socket);

      const keyMat = spec.mat.clone();
      const keyMesh = new THREE.Mesh(plateGeo, keyMat);
      keyMesh.position.set(spec.x, spec.y, 0.075);
      keyMesh.userData = { type: 'key', index: spec.idx };
      face.add(keyMesh);
      interactables.push(keyMesh);

      // 按压柔光波纹环
      const ringMat = new THREE.MeshBasicMaterial({
        color: theme.glow,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(spec.x, spec.y, 0.03);
      face.add(ring);

      widgets.keys.push({
        mesh: keyMesh,
        mat: keyMat,
        baseMatKey: spec.idx === 0 ? 'rose' : spec.idx === 1 ? 'mauve' : spec.idx === 2 ? 'sage' : spec.idx === 3 ? 'slate' : 'ochre',
        ring,
        ringMat,
        restZ: 0.075,
        press: 0,
        targetPress: 0,
        ripple: 0,
      });
    });
  }

  // =========================================================
  // 面 1 (+Y): 跷跷板开关
  // =========================================================
  {
    const face = createFaceAnchor(-Math.PI / 2, 0);

    // 凹槽底座
    const bezel = new THREE.Mesh(createRoundedPlate(0.92, 0.58, 0.06, 0.14), mats.recess);
    bezel.position.z = 0.0;
    face.add(bezel);

    // 翘板枢轴
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, 0.05);
    face.add(pivot);

    const halfGeo = createRoundedPlate(0.39, 0.44, 0.18, 0.08);
    const leftHalf = new THREE.Mesh(halfGeo, mats.slate);
    leftHalf.position.set(-0.19, 0, 0.06);
    leftHalf.userData = { type: 'rocker' };
    pivot.add(leftHalf);

    const rightHalf = new THREE.Mesh(halfGeo, mats.rose);
    rightHalf.position.set(0.19, 0, 0.06);
    rightHalf.userData = { type: 'rocker' };
    pivot.add(rightHalf);

    // 透明大命中热区（方便手指点按）
    const hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitPlane.position.z = 0.18;
    hitPlane.userData = { type: 'rocker' };
    face.add(hitPlane);
    interactables.push(leftHalf, rightHalf, hitPlane);

    // 顶部暖光指示灯
    const ledRing = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), mats.recess);
    ledRing.position.set(0, 0.48, 0.01);
    face.add(ledRing);

    const ledDot = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), mats.ledOn);
    ledDot.position.set(0, 0.48, 0.015);
    face.add(ledDot);

    widgets.rocker = {
      pivot,
      ledDot,
      isOn: true,
      angle: 0.26,
      targetAngle: 0.26,
    };
  }

  // =========================================================
  // 面 2 (+X): 阻尼波轮 (3 排防滑滚轮)
  // =========================================================
  {
    const face = createFaceAnchor(0, Math.PI / 2);
    const wheelMats = [mats.sage, mats.ochre, mats.mauve];
    const xs = [-0.46, 0, 0.46];

    xs.forEach((x, idx) => {
      // 凹槽
      const slot = new THREE.Mesh(createRoundedPlate(0.32, 0.96, 0.05, 0.08), mats.recess);
      slot.position.set(x, 0, -0.01);
      face.add(slot);

      // 滚轮组（绕 X 轴旋转）
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(x, 0, -0.06);
      face.add(wheelGroup);

      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.22, 24),
        wheelMats[idx]
      );
      drum.rotation.z = Math.PI / 2;
      drum.userData = { type: 'wheel', index: idx };
      wheelGroup.add(drum);

      // 16 道立体防滑齿纹
      const ridgeGeo = new THREE.BoxGeometry(0.23, 0.035, 0.045);
      for (let t = 0; t < 16; t++) {
        const a = (t / 16) * Math.PI * 2;
        const ridge = new THREE.Mesh(ridgeGeo, wheelMats[idx]);
        ridge.position.set(0, Math.sin(a) * 0.34, Math.cos(a) * 0.34);
        ridge.rotation.x = -a;
        ridge.userData = { type: 'wheel', index: idx };
        wheelGroup.add(ridge);
      }

      // 扩大命中区
      const hit = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 1.15),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, 0, 0.3);
      hit.userData = { type: 'wheel', index: idx };
      face.add(hit);
      interactables.push(drum, hit);

      widgets.wheels.push({
        group: wheelGroup,
        angle: 0,
        velocity: 0,
        lastStep: 0,
      });
    });
  }

  // =========================================================
  // 面 3 (-X): 360° 摇杆
  // =========================================================
  {
    const face = createFaceAnchor(0, -Math.PI / 2);

    // 圆形底座凹盘
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.05, 32), mats.recess);
    dish.rotation.x = Math.PI / 2;
    dish.position.z = 0.0;
    face.add(dish);

    // 摇杆枢轴
    const stickPivot = new THREE.Group();
    stickPivot.position.set(0, 0, 0.02);
    face.add(stickPivot);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.28, 20), mats.recess);
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.14;
    stickPivot.add(stem);

    // 蘑菇头帽
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.12, 28), mats.rose);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.28;
    cap.userData = { type: 'joystick' };
    stickPivot.add(cap);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 28), mats.body);
    capTop.rotation.x = Math.PI / 2;
    capTop.position.z = 0.345;
    capTop.userData = { type: 'joystick' };
    stickPivot.add(capTop);

    const hit = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.z = 0.36;
    hit.userData = { type: 'joystick' };
    face.add(hit);
    interactables.push(cap, capTop, hit);

    widgets.joystick = {
      pivot: stickPivot,
      tiltX: 0,
      tiltY: 0,
      targetX: 0,
      targetY: 0,
      dragging: false,
    };
  }

  // =========================================================
  // 面 4 (-Z): 刻度转盘
  // =========================================================
  {
    const face = createFaceAnchor(0, Math.PI);

    // 外圈底盘
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.66, 0.04, 36), mats.recess);
    baseRing.rotation.x = Math.PI / 2;
    face.add(baseRing);

    const dialGroup = new THREE.Group();
    dialGroup.position.z = 0.06;
    face.add(dialGroup);

    const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.59, 0.12, 36), mats.sage);
    disk.rotation.x = Math.PI / 2;
    disk.userData = { type: 'dial' };
    dialGroup.add(disk);

    // 凹陷指槽
    const dimple = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.04, 24), mats.body);
    dimple.rotation.x = Math.PI / 2;
    dimple.position.set(0.28, 0.22, 0.06);
    dimple.userData = { type: 'dial' };
    dialGroup.add(dimple);

    // 12 个极简刻度线
    const tickGeo = new THREE.BoxGeometry(0.024, 0.08, 0.02);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, mats.recess);
      tick.position.set(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.065);
      tick.rotation.z = a + Math.PI / 2;
      dialGroup.add(tick);
    }

    const hit = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.z = 0.14;
    hit.userData = { type: 'dial' };
    face.add(hit);
    interactables.push(disk, dimple, hit);

    widgets.dial = {
      group: dialGroup,
      angle: 0,
      velocity: 0,
      lastStep: 0,
    };
  }

  // =========================================================
  // 面 5 (-Y): 呼吸气囊 (长按蓄力发光)
  // =========================================================
  {
    const face = createFaceAnchor(Math.PI / 2, 0);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.05, 32), mats.recess);
    rim.rotation.x = Math.PI / 2;
    face.add(rim);

    // 半球柔和硅胶气囊
    const domeGeo = new THREE.SphereGeometry(0.5, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const dome = new THREE.Mesh(domeGeo, mats.bladder);
    dome.rotation.x = Math.PI / 2;
    dome.scale.set(1, 0.72, 1);
    dome.position.z = 0.01;
    dome.userData = { type: 'bladder' };
    face.add(dome);

    // 外围呼吸光晕环
    const haloMat = new THREE.MeshBasicMaterial({
      color: theme.glow,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 36), haloMat);
    halo.position.z = 0.04;
    face.add(halo);

    const hit = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.z = 0.36;
    hit.userData = { type: 'bladder' };
    face.add(hit);
    interactables.push(dome, hit);

    widgets.bladder = {
      mesh: dome,
      halo,
      haloMat,
      holding: false,
      charge: 0,
    };
  }

  // 应用新主题配色（实时无重建切换）
  function applyTheme(nextIdx) {
    const t = MORANDI_THEMES[nextIdx];
    mats.body.color.setHex(t.body);
    mats.recess.color.setHex(t.recess);
    mats.outline.color.setHex(t.outline);
    mats.sage.color.setHex(t.sage);
    mats.rose.color.setHex(t.rose);
    mats.slate.color.setHex(t.slate);
    mats.ochre.color.setHex(t.ochre);
    mats.mauve.color.setHex(t.mauve);
    mats.ledOff.color.setHex(t.recess);
    mats.ledOn.color.setHex(t.glow);
    mats.bladder.color.setHex(t.mauve);
    mats.bladder.emissive.setHex(t.ochre);

    widgets.keys.forEach((k) => {
      k.mat.color.setHex(t[k.baseMatKey]);
      k.ringMat.color.setHex(t.glow);
    });
    widgets.bladder.haloMat.color.setHex(t.glow);
  }

  return { root, interactables, widgets, applyTheme };
}
