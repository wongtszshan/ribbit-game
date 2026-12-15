function createRabbit() {
  const T = THREE,
    V = T.Vector3,
    pi = Math.PI,
    root = new T.Group(),
    bones = [],
    mats = [],
    skins = [];
  function put(p, o, x = 0, y = 0, z = 0) {
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function bone(p, n, ...a) {
    let b = put(p, new T.Bone(), ...a);
    b.name = n;
    bones.push(b);
    return b;
  }
  function map(w, h, fn) {
    let c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    fn(c.getContext("2d"));
    let t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  const grain = map(512, 512, (c) => {
    for (let i = 0; i < 512; i++)
      for (let j = 0; j < 512; j++) {
        let k = 215 + Math.random() * 40;
        c.fillStyle = "rgb(" + k + "," + k + "," + k + ")";
        c.fillRect(i, j, 1, 1);
      }
  });
  function mat(color, roughness = 0.86, tex = grain) {
    let m = new T.MeshStandardMaterial({ color, roughness, map: tex });
    mats.push(m);
    return m;
  }
  const fur = mat(0xffefd1),
    rust = mat(0xd95936),
    cloth = mat(0x939c79),
    trim = mat(0x647561),
    ink = mat(0x492a21),
    hide = mat(0xad5028, 0.56),
    edge = mat(0x70331e, 0.62),
    thread = mat(0xf5bc74),
    gold = mat(0xffbc48, 0.32);
  gold.metalness = 0.35;
  function mesh(p, g, m, ...a) {
    let o = put(p, new T.Mesh(g, m), ...a);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  function oval(p, m, x, y, z, a, b, c, r = 0) {
    let o = mesh(p, new T.SphereGeometry(1, 18, 12), m, x, y, z);
    o.scale.set(a, b, c);
    o.rotation.z = r;
    return o;
  }
  function line(p, m, r, pts) {
    return mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((v) => new V(...v))),
        24,
        r,
        8,
      ),
      m,
    );
  }
  // Profiles run from bottom to top. UV longitude zero faces the viewer.
  function shape(p, m, rows, child, shade = () => 1, n = 64) {
    let path = new T.CatmullRomCurve3(rows.map((r) => new V(...r))),
      pos = [],
      uv = [],
      idx = [],
      colors = [],
      joints = [],
      weights = [],
      h = rows.at(-1)[0] - rows[0][0],
      steps = m.map === face ? 80 : 32;
    for (let j = 0; j <= steps; j++) {
      let { x: y, y: w, z: d } = path.getPoint(j / steps),
        v = (y - rows[0][0]) / h;
      for (let i = 0; i <= n; i++) {
        let a = (i / n - 0.5) * 2 * pi,
          k = pos.length / 3,
          l = shade(v, a);
        let x = w * Math.sin(a),
          z = d * Math.cos(a);
        const bell = (x, width) => Math.exp(-((x / width) ** 2));
        if (m.map === face) {
          // Sculpt paired cheeks, muzzle and shallow raised eye surfaces.
          const u = Math.abs(a);
          z +=
            0.071 * bell(u, 0.32) * bell(v - 0.306, 0.135) +
            0.045 * bell(u - 0.79, 0.36) * bell(v - 0.304, 0.124);
          z +=
            0.036 *
            Math.max(
              0,
              1 - ((u - 0.408) / 0.259) ** 2 - ((v - 0.412) / 0.161) ** 2,
            ) **
              1.4;
          let fringe = bell(u - 1.6, 0.25);
          x +=
            Math.sign(a) *
            fringe *
            (0.044 * bell(v - 0.368, 0.026) +
              0.079 * bell(v - 0.285, 0.037) +
              0.047 * bell(v - 0.207, 0.033));
        }
        if (p.name.startsWith("Ear")) {
          x += (p.name.endsWith("L") ? -1 : 1) * 0.066 * Math.sin(v * pi);
          z += 0.063 * v ** 4 - 0.098 * bell(a, 0.64) * Math.sin(v * pi) ** 1.2;
          l *= 1 - 0.25 * bell(a, 0.51) * Math.sin(v * pi);
        }
        if (p.name === "Spine") {
          const pleat = 0.018 * Math.cos(10 * a) * bell(v - 0.16, 0.145);
          x += pleat * Math.sin(a);
          z += pleat * Math.cos(a);
        }
        pos.push(x, y, z);
        uv.push(i / n, v);
        colors.push(l, l, l);
        if (child) {
          let t = T.MathUtils.smoothstep(
            rows[0][0] < 0 ? 1 - v : v,
            0.28,
            0.74,
          );
          joints.push(0, 1, 0, 0);
          weights.push(1 - t, t, 0, 0);
        }
        if (i < n && j < steps)
          idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
    }
    let g = new T.BufferGeometry();
    function attr(key, a, s, cls = T.Float32BufferAttribute) {
      g.setAttribute(key, new cls(a, s));
    }
    attr("position", pos, 3);
    attr("uv", uv, 2);
    attr("color", colors, 3);
    g.setIndex(idx);
    g.computeVertexNormals();
    let normals = g.attributes.normal;
    for (let j = 0; j <= steps; j++) {
      let k = j * (n + 1);
      for (let i of [k, k + n]) normals.setX(i, 0);
    }
    let material = m.clone();
    mats.push(material);
    material.vertexColors = true;
    if (!child) return mesh(p, g, material);
    attr("skinIndex", joints, 4, T.Uint16BufferAttribute);
    attr("skinWeight", weights, 4);
    let o = put(root, new T.SkinnedMesh(g, material));
    p.updateWorldMatrix(true, true);
    g.applyMatrix4(p.matrixWorld);
    o.bind(new T.Skeleton([p, child]));
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    skins.push(o);
    return o;
  }
  function dot(c, color, x, y, w, h, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, 2 * pi);
    c.fill();
  }
  let faceCtx,
    face = map(2048, 768, (c) => (faceCtx = c));
  let mood = 0;
  function paint(blink) {
    let c = faceCtx;
    c.fillStyle = "#ffefd1";
    c.fillRect(0, 0, 2048, 768);
    function arc(x, y, bx, by, ex, ey, w) {
      c.lineCap = "round";
      c.strokeStyle = "#492922";
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(bx, by, ex, ey);
      c.stroke();
    }
    for (let s of [-1, 1]) {
      let x = 1024 + s * 133,
        b = 1024 + s * 257;
      c.save();
      c.translate(b, 519);
      c.scale(1, 0.74);
      let blush = c.createRadialGradient(0, 0, 18, 0, 0, 88);
      blush.addColorStop(0, "#ed7853");
      blush.addColorStop(0.65, "#f68d66");
      blush.addColorStop(1, "#ffab8100");
      dot(c, blush, 0, 0, 90, 90);
      c.restore();
      let brow = 286 - (mood === 1 ? 34 : 0);
      dot(c, "#704233", 1024 + s * 107, brow, 20, 6, s * 0.25);
      if (blink || mood === 2 || mood === 3) {
        arc(x - 56, 465, x, mood === 3 ? 518 : 390, x + 56, 465, 15);
        continue;
      }
      let h = mood === 1 ? 117 : 105;
      dot(c, "#48281c", x, 454, 81, h, -s * 0.13);
      dot(c, "#fff9ec", x, 461, 76, h - 1, -s * 0.13);
      let px = x - s * 21,
        py = mood === 1 ? 429 : 458;
      let iris = c.createLinearGradient(px, py - 45, px, py + 75);
      iris.addColorStop(0, "#271a18");
      iris.addColorStop(0.75, "#48271e");
      iris.addColorStop(1, "#955632");
      dot(c, iris, px, py, 46, 76);
      dot(c, "#fffae9", px - 14, py - 37, 10, 13);
      dot(c, "#ffdcac", px + 20, py + 29, 4, 6);
    }
    if (mood === 1) dot(c, "#4b261b", 1024, 604, 16, 21);
    else {
      if (mood === 2) {
        dot(c, "#633128", 1024, 606, 39, 34);
        dot(c, "#ff967c", 1024, 622, 27, 15);
      }
      arc(1024, 529, 1024, 569, 1024, 582, 9);
      for (let s of [-1, 1])
        arc(1024, 582, 1024 + 31 * s, 611, 1024 + 56 * s, 580, 10);
    }
    face.needsUpdate = true;
  }
  paint(false);
  let hips = bone(root, "Pelvis", 0, 0.56, 0),
    body = bone(hips, "Spine", 0, 0.54, 0),
    neck = bone(body, "Neck", 0, 0.739, 0),
    head = bone(neck, "Head", 0, 0.06, 0);
  let suit = shape(
    body,
    cloth,
    [
      [-0.83, 0, 0],
      [-0.77, 0.498, 0.39],
      [-0.55, 0.697, 0.509],
      [-0.25, 0.666, 0.491],
      [0.39, 0.46, 0.36],
      [0.72, 0.46, 0.32],
      [0.85, 0, 0],
    ],
    null,
    (v, a) =>
      1 - 0.32 * v ** 5 - 0.22 * Math.exp(-((Math.abs(a) - 1.5) ** 2) * 6) * v,
  );
  oval(body, trim, 0, 0.779, 0, 0.43, 0.15, 0.32);
  for (let i = 0; i < 10; i++) {
    let a = (i * pi) / 5;
    oval(
      body,
      cloth,
      0.37 * Math.sin(a),
      0.69,
      0.28 * Math.cos(a),
      0.174,
      0.116,
      0.145,
    );
  }
  line(body, trim, 0.021, [
    [-0.107, 0.46, 0.351],
    [0, 0.391, 0.371],
    [0.107, 0.46, 0.351],
  ]);
  shape(
    head,
    mat(0xffffff, 0.91, face),
    [
      [0, 0, 0],
      [0.078, 0.427, 0.366],
      [0.224, 0.751, 0.597],
      [0.38, 0.839, 0.676],
      [0.55, 0.789, 0.692],
      [0.91, 0.62, 0.577],
      [1.178, 0.33, 0.337],
      [1.27, 0, 0],
    ],
    null,
    (v) => 0.8 + 0.2 * Math.min(1, v * 3),
    144,
  );
  const nose = shape(
    head,
    rust,
    [
      [0, 0, 0],
      [0.012, 0.043, 0.027],
      [0.053, 0.08, 0.049],
      [0.115, 0.104, 0.063],
      [0.173, 0.074, 0.039],
      [0.188, 0, 0],
    ],
    null,
    () => 1,
    32,
  );
  nose.position.set(0, 0.342, 0.748);
  nose.rotation.z = pi;
  nose.position.y += 0.188;
  for (let i = -1; i <= 1; i++) {
    let lock = shape(
      head,
      fur,
      [
        [0, 0, 0],
        [0.095, 0.078, 0.075],
        [0.187, 0.052, 0.054],
        [0.231, 0.023, 0.022],
        [0.244, 0, 0],
      ],
      null,
      () => 1,
      20,
    );
    lock.position.set(i * 0.085 - 0.048, 1.146, 0.114);
    lock.rotation.z = -0.35 - i * 0.32;
    lock.scale.y = i === 0 ? 1.12 : 0.88;
  }
  let bag = bone(body, "Satchel", 0, 0.23, -0.46),
    straps = put(body, new T.Group()),
    limbs = [];
  const ears = map(512, 512, (c) => {
    c.fillStyle = "#ffefd1";
    c.fillRect(0, 0, 512, 512);
    dot(c, "#f09d79", 256, 266, 71, 226);
    c.fillStyle = "#d95732";
    c.fillRect(0, 0, 512, 82);
    dot(c, "#d95732", 256, 78, 128, 25);
  });
  for (let s of [-1, 1]) {
    let side = s < 0 ? "L" : "R";
    let ear = bone(head, "Ear" + side, s * 0.225, 1.095, 0),
      tip = bone(ear, "Tip" + side, 0, 0.68, 0);
    shape(
      ear,
      mat(0xffffff, 0.86, ears),
      [
        [0, 0, 0],
        [0.16, 0.116, 0.098],
        [0.742, 0.266, 0.182],
        [1.055, 0.229, 0.153],
        [1.24, 0.102, 0.084],
        [1.28, 0, 0],
      ],
      tip,
      (v) => 0.65 + 0.35 * Math.min(1, v * 3),
      40,
    );
    let arm = bone(body, "Arm" + side, s * 0.424, 0.57, 0),
      elbow = bone(arm, "Elbow" + side, 0, -0.415, 0),
      hand = bone(elbow, "Hand" + side, 0, -0.417, 0);
    shape(
      arm,
      fur,
      [
        [-0.84, 0, 0],
        [-0.763, 0.112, 0.114],
        [-0.41, 0.159, 0.158],
        [-0.125, 0.137, 0.146],
        [0.084, 0, 0],
      ],
      elbow,
      (v) => 1 - 0.32 * v * v,
      32,
    );
    oval(hand, rust, 0, 0, 0, 0.114, 0.15, 0.124);
    oval(hand, rust, -s * 0.088, 0.023, 0.063, 0.058, 0.084, 0.06);
    let thigh = bone(hips, "Thigh" + side, s * 0.34, 0, 0),
      knee = bone(thigh, "Knee" + side, 0, -0.19, 0),
      foot = bone(knee, "Foot" + side, 0, -0.24, 0);
    shape(
      thigh,
      fur,
      [
        [-0.475, 0, 0],
        [-0.4, 0.153, 0.164],
        [-0.13, 0.206, 0.205],
        [0.13, 0, 0],
      ],
      knee,
      (v) => 1 - 0.45 * v,
      32,
    );
    oval(foot, fur, 0, 0.014, 0.058, 0.239, 0.155, 0.312);
    for (let i = -1; i <= 1; i++)
      oval(
        foot,
        rust,
        i * 0.122,
        -0.017,
        0.281 - 0.032 * i * i,
        0.111,
        0.107,
        0.115,
      );
    limbs.push({ s, ear, tip, arm, elbow, thigh, knee, foot });
    line(straps, edge, 0.067, [
      [s * 0.36, 0.02, -0.42],
      [s * 0.404, 0.655, -0.24],
      [s * 0.391, 0.727, 0.013],
      [s * 0.353, 0.599, 0.255],
      [s * 0.333, 0.151, 0.365],
      [s * 0.512, -0.1, 0.304],
      [s * 0.535, -0.16, -0.317],
    ]);
    oval(straps, gold, s * 0.335, 0.18, 0.424, 0.047, 0.047, 0.029);
  }
  for (let i = 0; i < 7; i++)
    oval(
      body,
      i < 4 ? rust : fur,
      0.139 * Math.cos(i * 0.898),
      -0.405 + 0.139 * Math.sin(i * 0.898),
      -0.505,
      0.132,
      0.134,
      0.14,
    );
  oval(body, fur, 0, -0.45, -0.6, 0.19, 0.142, 0.099);
  function pad(x, y, z, w, h, d, m) {
    let g = new T.Shape(),
      r = Math.min(w, h) * 0.21;
    g.moveTo(r, 0);
    g.lineTo(w - r, 0);
    g.quadraticCurveTo(w, 0, w, r);
    g.lineTo(w, h - r);
    g.quadraticCurveTo(w, h, w - r, h);
    g.lineTo(r, h);
    g.quadraticCurveTo(0, h, 0, h - r);
    g.lineTo(0, r);
    g.quadraticCurveTo(0, 0, r, 0);
    let a = new T.ExtrudeGeometry(g, {
      depth: d,
      bevelSegments: 4,
      bevelSize: Math.min(0.04, d * 0.45),
      bevelThickness: d * 0.18,
    });
    return mesh(bag, a, m, x - w / 2, y - h / 2, z - d / 2);
  }
  pad(0, 0, -0.117, 0.879, 0.928, 0.31, edge);
  pad(0, 0, -0.166, 0.838, 0.902, 0.313, hide);
  pad(0, 0.225, -0.347, 0.872, 0.457, 0.077, hide);
  pad(0, -0.255, -0.372, 0.605, 0.284, 0.106, hide);
  pad(0, -0.179, -0.44, 0.601, 0.122, 0.036, edge);
  oval(bag, gold, 0, -0.208, -0.472, 0.041, 0.041, 0.02);
  line(bag, edge, 0.031, [
    [-0.117, 0.464, -0.135],
    [-0.073, 0.582, -0.135],
    [0.073, 0.582, -0.135],
    [0.117, 0.464, -0.135],
  ]);
  for (let s of [-1, 1]) {
    pad(0.482 * s, -0.18, -0.139, 0.139, 0.339, 0.218, hide);
    pad(0.493 * s, -0.075, -0.139, 0.162, 0.124, 0.244, edge);
    pad(0.276 * s, 0.045, -0.41, 0.084, 0.295, 0.033, edge);
    for (let k of [-1, 1]) {
      pad(0.276 * s, 0.023 + k * 0.046, -0.44, 0.129, 0.012, 0.012, gold);
      pad(0.276 * s + k * 0.059, 0.023, -0.44, 0.012, 0.088, 0.012, gold);
    }
    for (let i = 0; i < 7; i++)
      pad(s * 0.406, 0.06 + i * 0.054, -0.395, 0.009, 0.025, 0.005, thread);
  }
  for (let i = 0; i < 8; i++) {
    let a = (i * pi) / 4;
    oval(
      bag,
      fur,
      Math.sin(a) * 0.102,
      0.27 + Math.cos(a) * 0.102,
      -0.407,
      0.039,
      0.083,
      0.024,
      -a,
    );
  }
  oval(bag, gold, 0, 0.27, -0.43, 0.061, 0.061, 0.034);
  let last = false;
  function pose(t, mode = "idle", seconds = t) {
    let run = mode === "run",
      speed = run ? 1 : mode === "walk" ? 0.63 : 0,
      a = t * 2 * pi,
      f = Math.sin(a),
      bounce = (1 - Math.cos(a * 2)) * 0.5,
      plant = mode === "plant" ? 0.5 - 0.5 * Math.cos(a) : 0;
    body.rotation.set(
      speed * 0.187 + plant * 0.86,
      0.112 * f * speed,
      0.027 * f,
    );
    body.position.y = 0.54 + 0.013 * f + 0.037 * speed * bounce;
    head.rotation.set(
      (mood === 1 ? -0.16 : mood === 3 ? 0.16 : -0.023) +
        0.035 * Math.cos(a) -
        0.13 * speed -
        0.19 * plant,
      0.106 * f,
      (mood === 1 ? 0.155 : 0) + 0.038 * Math.sin(a + 0.7),
    );
    bag.rotation.x = -speed * 0.15 * bounce;
    for (let { s, ear, tip, arm, elbow, thigh, knee, foot } of limbs) {
      ear.rotation.set(
        -0.08 - speed * 0.469 + 0.061 * Math.cos(a + s * 0.39),
        0,
        -s * (mood === 3 ? 0.68 : 0.214) + 0.034 * f,
      );
      tip.rotation.x = 0.09 * Math.sin(a - 0.69) - 0.25 * speed;
      arm.rotation.set(
        -s * f * speed * 0.93 - 0.088 - plant * 1.16,
        0,
        s * (0.52 + 0.03 * f - plant * 0.22),
      );
      elbow.rotation.x = -0.098 - speed * 0.38 - plant * 0.15;
      let lift = Math.max(0, s * Math.cos(a)) * speed;
      thigh.rotation.x = s * f * speed + 0.55 * lift + plant * 0.71;
      knee.rotation.x = -lift * 1.07 - plant * 1.27;
      foot.rotation.x = -thigh.rotation.x - knee.rotation.x - 0.25 * lift;
    }
    hips.position.y =
      0.557 -
      Math.min(
        ...limbs.map(
          (l) =>
            0.19 * (1 - Math.cos(l.thigh.rotation.x)) +
            0.24 * (1 - Math.cos(l.thigh.rotation.x + l.knee.rotation.x)),
        ),
      ) +
      (run ? 0.071 * bounce : 0);
    let blink = seconds % 3.47 > 3.34;
    if (blink !== last) {
      paint(blink);
      last = blink;
    }
  }
  pose(0);
  return {
    root,
    bones,
    version: "V2.0.1",
    pose,
    expression(i) {
      mood = i;
      paint(last);
    },
    pack(v) {
      bag.visible = straps.visible = v;
    },
    blue(v) {
      suit.material.color.setHex(v ? 0x628ca2 : 0x939c79);
      cloth.color.copy(suit.material.color);
    },
    ao(v) {
      for (let m of mats)
        if (m.userData.ao || m.vertexColors) {
          m.userData.ao = true;
          m.vertexColors = v;
          m.needsUpdate = true;
        }
    },
  };
}
