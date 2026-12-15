// Mossbrook • west-bank market and crossings
function riverside() {
  const honey = 0xb57948,
    edge = 0x79442c,
    pine = 0xd89b61,
    cream = 0xffedc4;
  // A shallow bevel catches the light at the edges of sawn timber.
  const plank = new T.BoxGeometry(1, 1, 1, 4, 4, 4);
  const v = plank.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const point = new T.Vector3().fromBufferAttribute(v, i);
    const inner = point.clone().clampScalar(-0.455, 0.455);
    point.sub(inner).normalize().multiplyScalar(0.045).add(inner);
    v.setXYZ(i, point.x, point.y, point.z);
  }
  plank.computeVertexNormals();
  function board(p, k, ...a) {
    return shape(p, plank, k, ...a);
  }
  function deck(x, z) {
    return 0.035 + (z === 1 ? 0.385 : 0.225) * max(0, 1 - (x / 2.62) ** 2);
  }
  const shades = [0xbc804e, 0xc38a57, 0xc9905d, 0xb97d4e];
  for (let k = 0; k < 4; k++) {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 512;
    const c = cv.getContext("2d");
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 32; i++) {
      c.beginPath();
      c.strokeStyle = i % 4 ? "#96543028" : "#65331648";
      c.lineWidth = (i % 3) + 1;
      const x = (i * 39) % 128,
        y = ((i * 113 + k * 53) % 600) - 100;
      c.moveTo(x, y);
      c.bezierCurveTo(x + 9 * sin(i), y + 72, x - 8, y + 96, x + 4, y + 168);
      c.stroke();
    }
    c.strokeStyle = "#96543055";
    for (const r of [3, 7]) {
      c.beginPath();
      c.ellipse(32 + k * 21, 138 + k * 63, r, r * 2.3, 0.06, 0, PI * 2);
      c.stroke();
    }
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    mats[shades[k]] = new T.MeshStandardMaterial({
      color: shades[k],
      map,
      roughness: 0.92,
    });
  }
  function bridge(z) {
    const p = group(world, -6, 0, z),
      half = z === 1 ? 1.28 : 1.37;
    function span(x, u, d, h, w, b, k) {
      const y = deck(x, z),
        dy = deck(u, z) - y;
      board(
        p,
        k,
        (x + u) / 2,
        y + h + dy / 2,
        d,
        hypot(u - x, dy) + 0.012,
        w,
        b,
      ).rotation.z = Math.atan2(dy, u - x);
    }
    for (let j = 0; j < 15; j++) {
      const x = (j - 7) * 0.35,
        tilt = Math.atan2(deck(x + 0.175, z) - deck(x - 0.175, z), 0.35);
      const b = board(
        p,
        shades[(j * 7 + Math.floor(j / 3)) % 4],
        x,
        deck(x, z) - 0.073,
        0.019 * sin(j * 8),
        0.346,
        0.146,
        half * 2 + 0.2 + 0.046 * cos(j * 2),
      );
      b.rotation.z = tilt;
      for (let s of [-1, 1])
        L(p, edge, x, deck(x, z), s * (half - 0.17), 0.021, 0.011);
    }
    for (let s of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.215,
          y = deck(x, z),
          d = s * half;
        board(p, wood, x, (y + 0.51) / 2, d, 0.182, y + 1.27, 0.19);
        board(p, honey, x, y + 0.898, d, 0.211, 0.091, 0.222);
        for (let h of [0.66, 0.707])
          board(p, dark, x, y + h, d, 0.195, 0.031, 0.2);
        if (j < 2) {
          span(x, x + 1.215, d, 0.772, 0.133, 0.143, honey);
          span(x, x + 1.215, d, 0.368, 0.081, 0.084, wood);
          span(x, x + 1.215, d * 0.83, -0.192, 0.215, 0.186, edge);
        }
      }
      for (const a of [-1, 1]) {
        for (let n = 0; n < 4; n++) {
          const x = a * (2.05 + 0.25 * sin(n * 4)),
            d = s * (half + 0.3 + n * 0.27);
          shape(
            p,
            newRock,
            n % 2 ? 0x988970 : 0xb6a484,
            x,
            -0.045,
            d,
            0.28 + 0.09 * cos(n),
            0.19 + 0.095 * sin(n * 2),
            0.29,
          ).rotation.y = n;
          if (n === 2)
            for (let i = -2; i <= 2; i++)
              E(
                p,
                green,
                x + a * 0.35,
                0.104,
                d + i * 0.06,
                0.045,
                0.18 + 0.07 * cos(i),
                0.053,
              ).rotation.x = i * 0.33;
        }
      }
    }
  }
  const newRock = new T.DodecahedronGeometry(1, 0);
  for (const z of [1, -28.4, 28.4]) bridge(z);

  // Scalloped canvas hangs from a curved, continuous fabric roof.
  const fabric = new T.PlaneGeometry(0.54, 1, 1, 12);
  const a = fabric.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const u = 0.5 - a.getY(i);
    a.setXYZ(
      i,
      a.getX(i),
      2.98 - 0.35 * u - 0.096 * sin(PI * u),
      0.04 + 1.65 * u,
    );
  }
  fabric.computeVertexNormals();
  const hem = new T.Shape();
  hem.moveTo(-0.27, 0.02);
  hem.lineTo(0.27, 0.02);
  hem.lineTo(0.27, -0.114);
  hem.quadraticCurveTo(0, -0.304, -0.27, -0.114);
  hem.closePath();
  const skirt = new T.ExtrudeGeometry(hem, {
    depth: 0.03,
    bevelEnabled: false,
    curveSegments: 10,
  });
  const russet = 0xd65f28,
    ink = 0x38221e;
  let face,
    tail,
    eyes = [];
  function shop(p) {
    for (let j = -5; j <= 5; j++) {
      const h = 1.86 - 0.675 * abs(j * 0.415);
      if (abs(j) > 1)
        board(p, 0xe9b879, j * 0.415, 3 + h / 2, 0.03, 0.025, h, 0.025);
    }
    for (let j = -4; j <= 4; j++) {
      const k = j % 2 ? cream : 0xf1ac3e;
      const cloth = shape(p, fabric, k, j * 0.54, 0, 0, 1, 1, 1);
      cloth.material.side = T.DoubleSide;
      shape(p, skirt, k, j * 0.54, 2.63, 1.68, 1, 1, 1);
    }
    board(p, edge, 0, 2.55, 1.51, 4.79, 0.104, 0.11);
    board(p, 0x583823, 0, 1.46, 0.012, 4.33, 2.43, 0.12);
    for (let j = -6; j <= 6; j++)
      board(p, 0x70442b, j * 0.322, 1.52, 0.077, 0.308, 2.28, 0.067);
    board(p, wood, 0, 0.46, 0.9, 4.46, 0.87, 0.74);
    for (let j = -7; j <= 7; j++)
      board(
        p,
        j % 3 ? honey : 0xb97946,
        j * 0.291,
        0.46,
        1.28,
        0.282,
        0.75,
        0.075,
      );
    board(p, edge, 0, 0.135, 1.334, 4.55, 0.155, 0.137);
    board(p, pine, 0, 0.902, 1, 4.63, 0.134, 0.983);
    board(p, wood, 0, 0.796, 1.36, 4.63, 0.067, 0.137);
    for (const s of [-1, 1]) {
      board(p, honey, 2.22 * s, 1.3, 1.49, 0.14, 2.6, 0.15);
      board(p, wood, 2.22 * s, 2.28, 1.21, 0.112, 0.73, 0.115).rotation.x =
        0.78;
      board(p, edge, 2.22 * s, 0.16, 1.49, 0.2, 0.32, 0.21);
      board(p, wood, 1.57 * s, 1.74, 0.26, 1.14, 0.085, 0.38);
      for (let j = 0; j < 3; j++) {
        const x = s * (1.23 + 0.331 * j);
        L(p, j === 1 ? green : 0xbb653d, x, 1.934, 0.285, 0.124, 0.303);
        L(p, pine, x, 2.09, 0.285, 0.138, 0.056);
        L(p, cream, x, 1.92, 0.285, 0.126, 0.095);
      }
      const tray = group(p, s * 1.438, 0.99, 1.014);
      for (const t of [-1, 1]) {
        board(tray, wood, 0, 0.072, t * 0.36, 1.316, 0.187, 0.055);
        board(tray, honey, t * 0.63, 0.072, 0, 0.063, 0.225, 0.7);
      }
      for (let j = 0; j < 8; j++) {
        const x = ((j % 4) - 1.5) * 0.293,
          z = j < 4 ? -0.16 : 0.137,
          y = 0.185 + 0.027 * cos(j * 5);
        E(
          tray,
          s === 1 ? (j % 3 ? 0x90b041 : 0x668f37) : j % 3 ? 0xe34220 : 0xf67c25,
          x,
          y,
          z,
          0.159,
          0.15,
          0.15,
        );
        E(
          tray,
          0x48682a,
          x + 0.039,
          y + 0.143,
          z,
          0.086,
          0.031,
          0.049,
        ).rotation.z = 0.57;
      }
    }
    for (const [x, z, r] of [
      [-2.68, 0.58, 0.42],
      [2.64, 0.5, 0.38],
    ]) {
      for (let j = 0; j < 5; j++) {
        const u = x + 0.24 * cos(j * 2.41),
          d = z + 0.217 * sin(j * 2.41),
          h = 1.25 + 0.106 * sin(j * 5);
        L(p, green, u, h - 0.16, d, 0.014, 0.32);
        for (let i = 0; i < 5; i++)
          E(
            p,
            j % 2 ? cream : 0xffab26,
            u + 0.059 * cos(i * 1.257),
            h + 0.062 * sin(i * 1.257),
            d,
            0.049,
            0.05,
            0.038,
          );
        E(p, 0xe5841d, u, h, d + 0.04, 0.047);
      }
      L(p, honey, x, 0.451, z, r, 0.89);
      for (let h of [0.14, 0.73]) L(p, dark, x, h, z, r + 0.014, 0.07);
      L(p, edge, x, 0.898, z, r, 0.046);
      for (let i = 0; i < 9; i++)
        E(
          p,
          i % 2 ? green : 0x819b47,
          x + 0.22 * cos(i * 2.4),
          1.03,
          z + 0.22 * sin(i * 2.4),
          0.096,
          0.25,
          0.082,
        ).rotation.z = cos(i * 2.4);
    }
    // Independent shopkeeper rig so only the moving parts bypass static batching.
    const fox = group(S, -12, 0, -4.43);
    E(fox, russet, 0, 0.956, 0, 0.411, 0.55, 0.34);
    E(fox, 0x416951, 0, 1.025, 0.112, 0.389, 0.39, 0.288);
    E(fox, 0xf8bd4b, 0, 1.156, 0.407, 0.048);
    tail = group(fox, -0.26, 0.886, -0.15);
    E(tail, russet, -0.31, 0.28, 0, 0.17, 0.406, 0.17).rotation.z = 0.91;
    E(tail, cream, -0.58, 0.534, 0, 0.121, 0.208, 0.119).rotation.z = 0.58;
    face = group(fox, 0, 1.69, 0.171);
    const fur = new T.SphereGeometry(1, 56, 40),
      pos = fur.attributes.position,
      colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const w = 0.52 + 0.105 * Math.exp(-((y + 0.32) ** 2) * 6);
      pos.setXYZ(i, x * w, y * 0.436, z * 0.436);
      const color = new T.Color(russet).lerp(
        new T.Color(cream),
        T.MathUtils.smoothstep(-y + 0.42 * abs(x), 0.415, 0.47),
      );
      colors.push(...color.toArray());
    }
    fur.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    fur.computeVertexNormals();
    const head = new T.Mesh(
      fur,
      new T.MeshStandardMaterial({ vertexColors: true }),
    );
    head.castShadow = true;
    face.add(head);
    const earGeo = new T.ConeGeometry(1, 1, 24, 4);
    for (const s of [-1, 1]) {
      const ear = group(face, 0.365 * s, 0.398, 0.049);
      ear.rotation.z = -0.315 * s;
      ear.scale.set(1.23, 1.26, 1.13);
      shape(ear, earGeo, russet, 0, 0, 0, 0.191, 0.527, 0.149);
      shape(ear, earGeo, 0xffc196, 0, -0.023, 0.082, 0.122, 0.354, 0.093);
      shape(ear, earGeo, edge, 0, 0.212, 0, 0.043, 0.112, 0.035);
      E(face, edge, s * 0.217, 0.088, 0.398, 0.041, 0.011, 0.016).rotation.z =
        -s * 0.14;
      const eye = group(face, 0.207 * s, -0.03, 0.408);
      eyes.push(eye);
      E(eye, ink, 0, 0, 0, 0.038, 0.062, 0.032);
      E(eye, cream, -0.009, 0.022, 0.03, 0.009);
      E(face, 0xf18c59, 0.337 * s, -0.109, 0.352, 0.061, 0.028, 0.019);
      E(fox, russet, 0.32 * s, 1.083, 0.32, 0.117, 0.141, 0.282).rotation.x =
        0.29;
      E(fox, ink, 0.32 * s, 1.042, 0.554, 0.108, 0.091, 0.112);
      E(face, cream, s * 0.063, -0.166, 0.405, 0.106, 0.088, 0.081);
    }
    E(face, ink, 0, -0.122, 0.487, 0.059, 0.041, 0.037);
  }
  function animate(t, p) {
    const close = max(0, 1 - hypot(p.x + 12, p.z + 4.43) / 7);
    face.rotation.y =
      0.59 * close * Math.tanh((p.x + 12) * 0.8) + 0.065 * sin(t * 1.4);
    face.rotation.x = 0.045 * sin(t * 1.95);
    tail.rotation.z = 0.14 * sin(t * 2.57);
    for (const eye of eyes)
      eye.scale.y = 1 - 0.958 * max(0, 1 - abs((t % 4.1) - 2.1) * 12);
  }
  return { deck, shop, animate };
}
