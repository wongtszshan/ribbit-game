function createPlushRabbit(customHead=false) {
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
            (0.027 * bell(v - 0.368, 0.035) +
              0.034 * bell(v - 0.285, 0.037) +
              0.022 * bell(v - 0.207, 0.033));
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
    c.fillStyle = "#fff3e7";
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
      let x = 1024 + s * 146,
        b = 1024 + s * 266;
      c.save();
      c.translate(b, 494);
      c.scale(1, 0.74);
      let blush = c.createRadialGradient(0, 0, 44, 0, 0, 80);
      blush.addColorStop(0, "#f08972");
      blush.addColorStop(0.65, "#f59980");
      blush.addColorStop(1, "#ffab8100");
      dot(c, blush, 0, 0, 90, 90);
      c.restore();
      let brow = 201 - (mood === 1 ? 34 : 0);
      dot(c, "#704233", 1024 + s * 119, brow, 28, 10, s * 0.25);
      if (blink || mood === 2 || mood === 3) {
        arc(x - 56, 422, x, mood === 3 ? 518 : 390, x + 56, 422, 15);
        continue;
      }
      let h = mood === 1 ? 122 : 106;
      dot(c, "#48281c", x, 398, 88, h, -s * 0.13);
      dot(c, "#fffdf6", x, 408, 84, h - 1, -s * 0.13);
      let px = x - s * 21,
        py = mood === 1 ? 381 : 422;
      let iris = c.createLinearGradient(px, py - 45, px, py + 75);
      iris.addColorStop(0, "#271a18");
      iris.addColorStop(0.75, "#48271e");
      iris.addColorStop(1, "#955632");
      dot(c, iris, px, py, 57, 83);
      dot(c, "#20100e", px, py - 7, 41, 60);
      dot(c, "#fffae9", px - 20, py - 46, 10, 13);
      
    }
    if (mood === 1) dot(c, "#4b261b", 1024, 604, 16, 21);
    else {
      if (mood === 2) {
        dot(c, "#633128", 1024, 606, 39, 34);
        dot(c, "#ff967c", 1024, 622, 27, 15);
      }
      arc(1024, 498, 1024, 514, 1024, 535, 5);
      for (let s of [-1, 1])
        arc(1024, 535, 1024 + 23 * s, 567, 1024 + 51 * s, 532, 5);
    }
    face.needsUpdate = true;
  }
  if(!customHead) paint(false);
  let hips = bone(root, "Pelvis", 0, 0.56, 0),
    body = bone(hips, "Spine", 0, 0.54, 0),
    neck = bone(body, "Neck", 0, 0.739, 0),
    head = bone(neck, "Head", 0, 0.06, 0);
  let suit = shape(
    body,
    cloth,
    [
      [-0.54, 0, 0],
      [-0.49, 0.57, 0.366],
      [-0.405, 0.707, 0.452],
      [-0.25, 0.705, 0.491],
      [0.39, 0.518, 0.36],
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
      0.36 * Math.sin(a),
      0.69,
      0.303 * Math.cos(a),
      0.138, .19, .136, -.55*Math.sin(a)
    );
  }
  // Layer the collar over the linen bib.
  for(const side of [-1,1])for(let j=0;j<3;j++){
    oval(body,cloth,side*(.057+.102*j),.548+.05*j,.39-.027*j,.086,.148,.059,-side*(.47+.22*j));
  }
  if(!customHead){
  shape(
    head,
    mat(0xffffff, 0.91, face),
    [
      [0, 0, 0],
      [0.078, 0.505, 0.405],
      [0.224, 0.827, 0.63],
      [0.38, 0.896, 0.692],
      [0.55, 0.848, 0.707],
      [0.91, 0.674, 0.602],
      [1.178, 0.372, 0.36],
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
  nose.scale.set(1.33,1.54,1.19);
  nose.position.set(0, 0.389, 0.722);
  
  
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
  }
  let bag = bone(body, "Satchel", 0, 0.23, -0.46),
    straps = put(body, new T.Group()),
    limbs = [];
  const ears = map(512, 512, (c) => {
    c.fillStyle = "#fff3e7";
    c.fillRect(0, 0, 512, 512);
    dot(c, "#f09d79", 256, 266, 65, 225);
    c.fillStyle = "#e66540";
    c.fillRect(0, 0, 512, 82);
    dot(c, "#e66540", 256, 78, 128, 25);
  });
  for (let s of [-1, 1]) {
    let side = s < 0 ? "L" : "R";
    let ear = bone(head, "Ear" + side, s * 0.24, 1.095, 0),
      tip = bone(ear, "Tip" + side, 0, 0.68, 0);
    if(!customHead) shape(
      ear,
      mat(0xffffff, 0.86, ears),
      [
        [0, 0, 0],
        [0.16, 0.148, 0.118],
        [0.742, 0.309, 0.205],
        [1.055, 0.277, 0.175],
        [1.24, 0.148, 0.11],
        [1.28, 0, 0],
      ],
      tip,
      (v) => 0.65 + 0.35 * Math.min(1, v * 3),
      40,
    );
    let arm = bone(body, "Arm" + side, s * 0.508, 0.57, 0),
      elbow = bone(arm, "Elbow" + side, 0, -0.415, 0),
      hand = bone(elbow, "Hand" + side, 0, -0.417, 0);
    shape(
      arm,
      fur,
      [
        [-0.84, 0, 0],
        [-0.763, 0.141, 0.131],
        [-0.41, 0.177, 0.169],
        [-0.125, 0.137, 0.146],
        [0.084, 0, 0],
      ],
      elbow,
      (v) => 1 - 0.32 * v * v,
      32,
    );
    oval(hand, rust, 0, 0, 0, 0.144, 0.163, 0.132);
    oval(hand, rust, -s * 0.088, 0.023, 0.063, 0.058, 0.084, 0.06);
    for(let n=-1;n<=1;n++)oval(hand,rust,n*.075,-.061,.056,.065,.097,.081);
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
    const buckle=mat(0x957e6a,.41);
    line(straps,buckle,.013,[[.26,.24],[.41,.24],[.419,.22],[.419,.12],[.4,.11],[.26,.11],[.252,.12],[.252,.225],[.26,.24]].map(([x,y])=>[x*s,y,.435]));
    oval(thigh,cloth,0,.082,0,.387,.342,.471);
    oval(thigh,trim,0,-.166,0,.311,.095,.319);
  }
  oval(body,fur,0,-.58,-.584,.213,.206,.215);
  if(!customHead) for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const lock=oval(head,fur,side*(.835-.026*j),.49-.11*j,.005,
        .141-.014*j,.062,.098,-side*(.29+.32*j));
      lock.rotation.y=side*.14;
    }
  }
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
  // Rounded full-height satchel. Embroidery follows the outer leather panels.
  const copper=mat(0xff9046), pewter=mat(0xa69a90,.38);
  pewter.metalness=.42;
  pad(0,-.076,-.153,1.08,1.185,.436,edge);
  pad(0,-.083,-.196,1.066,1.148,.425,hide);
  pad(0,-.258,-.45,.903,.61,.075,hide);
  pad(0,.251,-.49,.917,.504,.085,hide);
  pad(0,-.056,-.521,.164,.131,.044,edge);
  oval(bag,pewter,0,-.065,-.561,.041,.032,.023);
  line(bag,edge,.029,[[-.153,.5,-.21],[-.094,.655,-.21],[.094,.655,-.21],[.153,.5,-.21]]);
  const emblem=[[0,.068],[-.126,.09],[-.17,.14],[-.125,.231],[-.084,.259],[-.133,.359],[-.113,.421],[-.057,.4],[-.021,.291],[.021,.291],[.057,.4],[.113,.421],[.133,.359],[.084,.259],[.125,.231],[.17,.14],[.126,.09],[0,.068]];
  line(bag,copper,.009,emblem.map(([x,y])=>[x,y,-.556]));
  oval(bag,copper,0,.143,-.558,.029,.019,.011);
  for(const side of [-1,1]){
    oval(bag,copper,side*.069,.181,-.558,.013,.018,.01);
    pad(.562*side,-.307,-.182,.167,.413,.293,hide);
    pad(.569*side,-.148,-.182,.174,.14,.305,edge);
    oval(bag,pewter,.675*side,-.24,-.18,.023,.063,.033);
  }
  const mountains=[[.39,-.489],[.251,-.354],[.168,-.41],[-.003,-.235],[-.126,-.393],[-.202,-.326],[-.386,-.481]];
  for(let j=1;j<mountains.length;j++)line(bag,copper,.011,mountains.slice(j-1,j+1).map(([x,y])=>[x,y,-.506]));
  oval(bag,copper,.313,-.226,-.507,.042,.042,.013);
  // One mesh for both rows of saddle stitches.
  const stitch=new T.InstancedMesh(new T.BoxGeometry(.022,.005,.006),thread,76);
  const pen=new T.Object3D();
  let count=0;
  for(const [y,z] of [[.032,-.554],[-.531,-.505]]){
    for(let j=-10;j<=10;j++){
      pen.position.set(j*.037,y,z);pen.rotation.z=0;pen.updateMatrix();stitch.setMatrixAt(count++,pen.matrix);
    }
    for(const sign of [-1,1])for(let j=0;j<8;j++){
      pen.position.set(sign*.426,y+.062+.043*j,z);pen.rotation.z=pi/2;pen.updateMatrix();stitch.setMatrixAt(count++,pen.matrix);
    }
  }
  stitch.count=count;
  bag.add(stitch);
  let last = false;
  const bloom=put(body,new T.Group(),0,.23,.46);
  const jade=mat(0x709135), rose=mat(0xff8898);
  line(bloom,jade,.014,[[.025,-.22,0],[0,0,0],[-.013,.39,.22]]);
  for(const s of [-1,1]) oval(bloom,jade,.069*s,.188,.098,.044,.091,.022,-s*.92);
  for(let j=0;j<6;j++){
    const a=j*pi/3+.12;
    oval(bloom,rose,-.013-.127*Math.sin(a),.395+.127*Math.cos(a),.25,.082,.115,.043,a);
  }
  oval(bloom,mat(0xffc246),-.013,.395,.299,.071,.068,.04);
  const foxtail=put(body,new T.Group(),0,.23,.46);
  const straw=mat(0xdaac63);
  for(let j=0;j<2;j++){
    const points=[[j*.055,-.36,-.08],[.02*j,0,.01],[-.15,.66,.35],[-.29,1.16,.466],[-.52+j*.084,1.67+j*.15,.47]];
    line(foxtail,jade,.009,points);
    const stalk=new T.CatmullRomCurve3(points.map(q=>new V(...q)));
    const seeds=new T.InstancedMesh(new T.SphereGeometry(1,6,4),straw,160);
    const blade=new T.Object3D();
    for(let k=0;k<160;k++){
      const t=k/160,a=k*2.4, r=.012+.042*Math.sin(pi*t);
      blade.position.copy(stalk.getPoint(.68+.32*t));
      blade.position.x+=r*Math.sin(a);blade.position.z+=r*Math.cos(a);
      blade.scale.set(.009,.058,.009);
      blade.rotation.set(.49*Math.cos(a),0,.34-.52*Math.sin(a));
      blade.updateMatrix();seeds.setMatrixAt(k,blade.matrix);
    }
    foxtail.add(seeds);
  }
  const downAxis=new V(0,-1,0);
  function pose(t, mode = "idle", seconds = t) {
    bloom.visible=mode==="flower";
    foxtail.visible=mode==="grass";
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
        -s * (mood === 3 ? 0.68 : 0.265) + 0.034 * f,
      );
      tip.rotation.x = 0.09 * Math.sin(a - 0.69) - 0.25 * speed;
      arm.rotation.set(
        -s * f * speed * 0.93 - 0.088 - plant * 1.16,
        0,
        s * (0.35 + 0.03 * f - plant * 0.22),
      );
      elbow.rotation.x = -0.098 - speed * 0.38 - plant * 0.15;
      if(bloom.visible||foxtail.visible){
        arm.quaternion.setFromUnitVectors(downAxis,new V(.01*s,-.34,.24).normalize());
        elbow.quaternion.setFromUnitVectors(downAxis,new V(-.404*s,0,.245).normalize().applyQuaternion(arm.quaternion.clone().invert()));
        head.rotation.x=.12+.04*f;
      }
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
    if (!customHead && blink !== last) {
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
      if(!customHead) paint(last);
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
