// Mossbrook 7.5 — metres, +Z south. Shared by scenery, movement and camera.
function landscape() {
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  const coast = (x) => 86 + 3.8 * sin(x * 0.11) + 2 * sin(x * 0.19 + 0.8);
  const beach = (x, z) => z - coast(x);
  const inside = (x, z) =>
    abs(x) < 96 && z > -92 && beach(x, z) < -0.5 && (z > -79 || abs(x + 6) > 9);
  function height(x, z) {
    // Rounded flat pad for the village. Blend through the orchard instead
    // of starting the mountains at the edges of a square.
    const pad = hypot(max(0,abs(x)-14),max(0,abs(z)-8));
    if (pad<=3.5) return 0;
    const radius = hypot(x,z);
    const land = smooth(radius,29,65);
    const valley = abs(x+6);
    const bank = smooth(valley,4,25)*smooth(stream.distance(x,z),1.5,9);
    const roll =
      2.7 +
      1.55 * sin(0.092 * x + 0.052 * z) +
      1.15 * cos(0.127 * z - 0.033 * x) +
      0.38 * sin(0.24 * x + 0.13 * z);
    const bump = (a, b, r) =>
      Math.exp(-(((x - a) ** 2 + (z - b) ** 2) / (r * r)));
    const peaks =
      9 * bump(64, 6, 21) +
      7 * bump(-64, -47, 23) +
      12 * bump(45, -75, 25) +
      8 * bump(-63, 41, 24);
    const ridge = 14 * smooth(max(abs(x), -z), 93, 114);
    // Low, asymmetric foothills flank the three crossings. Leave the mill
    // and its fenced approach level and preserve the existing shoreline.
    const d = beach(x,z);
    const relief = smooth(pad,3.5,15)*(1-smooth(radius,39,62));
    let hills = 0, mill = 1;
    if (relief>0) {
      mill = smooth(hypot(max(0,abs(x-1)-3.9),max(0,abs(z+27)-8)),0,8);
      const shoulder = smooth(valley,4,16)*smooth(stream.distance(x,z),1.5,7);
      const folds = .37*sin(.21*x+.11*z)+.26*cos(.27*z-.09*x);
      hills = relief*shoulder*mill*(
        .65+folds+2.8*bump(29,-3,11)+3.8*bump(22,26,14)
        +2.6*bump(-32,13,14)+3.4*bump(-26,-22,13)+3*bump(21,-32,14)
        +1.9*bump(-20,34,11)
      );
    }
    return (
      (hills + mill * land * bank * (roll + peaks) + ridge) * (1 - smooth(d, -26, -7)) -
      0.145 * smooth(d, -5, 0) -
      1.7 * smooth(d, 0, 5)
    );
  }
  const routes = [
    [
      [-28, 1],
      [-43, 1],
      [-55, -10],
      [-67, -31],
      [-61, -52],
      [-39, -66],
      [-17, -70],
      [-10, -75],
    ],
    [
      [-55, -10],
      [-71, 12],
      [-64, 34],
      [-40, 54],
      [-18, 60],
      [-11, 77],
    ],
    [
      [-14, -25],
      [-26, -35],
      [-43, -38],
      [-61, -52],
    ],
    [
      [-22, 19],
      [-35, 31],
      [-42, 48],
      [-40, 54],
    ],
    [
      [4, -28],
      [7, -40],
      [1, -55],
      [9, -69],
      [31, -66],
      [52, -58],
      [73, -35],
      [68, -10],
      [62, 7],
      [70, 29],
      [55, 54],
      [51, 72],
    ],
    [
      [1, -55],
      [-2, -69],
      [-2, -75],
    ],
    [
      [28, 1],
      [42, -2],
      [55, 4],
      [62, 7],
    ],
    [
      [19, -22],
      [34, -31],
      [43, -48],
      [52, -58],
    ],
    [
      [0, 28],
      [2, 41],
      [12, 55],
      [9, 72],
      [15, 78],
    ],
    [
      [12, 55],
      [33, 60],
      [55, 54],
    ],
    [
      [20, 21],
      [34, 36],
      [37, 51],
      [33, 60],
    ],
  ];
  const paths = routes.map((line) =>
    new T.CatmullRomCurve3(
      line.map(([x, z]) => new T.Vector3(x, 0, z)),
    ).getSpacedPoints(line.length * 16),
  );
  const clear = (x, z, r = 2.3) =>
    paths.every((path) =>
      path.every((p) => (x - p.x) ** 2 + (z - p.z) ** 2 > r * r),
    );
  let seed = 4337;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function paint(village) {
    const tex = document.createElement("canvas"),
      c = tex.getContext("2d");
    tex.width = tex.height = 3072;
    const base = document.createElement("canvas"),
      b = base.getContext("2d");
    base.width = base.height = 1024;
    const raw = b.createImageData(1024, 1024);
    for (let j = 0; j < 1024; j++)
      for (let i = 0; i < 1024; i++) {
        const x = i / 4 - 128,
          z = j / 4 - 128,
          k = (j * 1024 + i) * 4;
        const noise =
          sin(0.34 * x + 0.24 * z) +
          0.45 * sin(1.41 * z + 0.6 * x) +
          0.37 * cos(1.75 * x - 0.53 * z) +
          0.73 * (rng() - 0.5);
        const f = smooth(-x, 32, 66) * smooth(-z, 5, 42),
          a = smooth(beach(x, z) + noise * 0.52, -10, -8);
        const w = 9 * noise + 7 * sin(x * 0.067 - z * 0.11) - 18 * f;
        raw.data[k] = 145 + w - 19 * f + a * 90;
        raw.data[k + 1] = 177 + w + a * 28;
        raw.data[k + 2] = 77 + w * 0.68 + a * 73;
        raw.data[k + 3] = 255;
      }
    b.putImageData(raw, 0, 0);
    c.drawImage(base, 0, 0, 3072, 3072);
    c.save();
    c.translate(1536, 1536);
    c.scale(12, 12);
    c.drawImage(village, -38, -38, 76, 76);
    c.lineJoin = c.lineCap = "round";
    for (const path of paths) {
      c.beginPath();
      for (const p of path) c.lineTo(p.x, p.z);
      for (const [width, col] of [
        [2.52, "#c5aa6655"],
        [2.22, "#dfae72"],
        [1.96, "#e7b97e"],
      ]) {
        c.lineWidth = width;
        c.strokeStyle = col;
        c.stroke();
      }
      // Irregular ochre shoulders, with broken grass bleeding into the lane.
      path.forEach((p,i)=>{
        const q=path[i+1]||path[i-1]||p, a=Math.atan2(q.z-p.z,q.x-p.x);
        for(const side of [-1,1]){
          const w=side*(1.11+.13*sin(i*1.7+side));
          c.fillStyle=sin(3*i+side)>.3?'#86954276':'#e5b974ab';
          c.beginPath();
          c.ellipse(p.x-w*sin(a),p.z+w*cos(a),.23+.12*cos(i),.095,a+.27*sin(i),0,2*PI);
          c.fill();
        }
      });
      for (const p of path)
        for (let n = 0; n < 12; n++) {
          c.fillStyle = n % 2 ? "#ffe4ac46" : "#86522e24";
          c.fillRect(
            p.x + 2.1 * rng() - 1.05,
            p.z + 2.1 * rng() - 1.05,
            0.05 + rng() * 0.19,
            0.07,
          );
        }
    }
    for (let i = 0; i < 24500; i++) {
      const x = rng() * 200 - 100,
        z = rng() * 190 - 98;
      if (max(abs(x), abs(z)) < 35) continue;
      c.fillStyle = i % 3 ? "#fff3b626" : "#5c412a24";
      c.beginPath();
      c.ellipse(x, z, 0.09 + rng() * 0.28, 0.054, 0.3 * sin(i), 0, PI * 2);
      c.fill();
    }
    c.restore();
    return tex;
  }
  function build(time, waterTint) {
    const rock = new T.DodecahedronGeometry(1, 0),
      ridgeRock = new T.IcosahedronGeometry(1, 3),
      pine = new T.CylinderGeometry(0.034, 1, 1, 32, 7);
    const needles = pine.attributes.position;
    for (let i = 0; i < needles.count; i++) {
      const x = needles.getX(i),
        z = needles.getZ(i),
        y = needles.getY(i),
        a = Math.atan2(x, z);
      const fringe =
        0.11 * sin(9 * a) + 0.074 * cos(15 * a) + 0.06 * sin(5 * a);
      const r = 1 + fringe + 0.21 * sin((y + 0.5) * PI) + .08*cos(18*y+3*a);
      needles.setXYZ(i, x * r, y - fringe * (0.5 - y) * 0.66, z * r);
    }
    pine.computeVertexNormals();
    const crownMat = [0x335d47, 0x50734a, 0x75934e, 0xf5969e, 0xffc5bf];
    const petals = document.createElement("canvas");
    petals.width = petals.height = 256;
    const brush = petals.getContext("2d");
    brush.fillStyle = "#ffece8";
    brush.fillRect(0, 0, 256, 256);
    for (let n = 1; n < 520; n++) {
      const x = 128 + 121 * sin(n * 3.42),
        y = 128 + 121 * cos(n * 7.13);
      brush.fillStyle = n % 3 ? "#fffaf2ad" : "#ce668d61";
      for (let j = 0; j < 5; j++) {
        brush.beginPath();
        brush.arc(
          x + 4 * cos(j * 1.257),
          y + 4 * sin(j * 1.257),
          3.2,
          0,
          2 * PI,
        );
        brush.fill();
      }
    }
    for (const k of crownMat) {
      const tx =
        k > 0xffffff / 2 ? new T.CanvasTexture(petals) : leafTex.clone();
      tx.colorSpace = T.SRGBColorSpace;
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.set(1.65, 0.93);
      tx.needsUpdate = true;
      mats[k] = new T.MeshLambertMaterial({
        color: k,
        map: tx,
        emissive: k,
        emissiveIntensity: k < 0x800000 ? 0.38 : 0.21,
      });
    }
    function stone(x, z, r, h, k) {
      const o = shape(
        world,
        r > 6 ? ridgeRock : rock,
        k,
        x,
        height(x, z) - 0.12,
        z,
        r,
        h,
        r * 0.81,
      );
      o.rotation.set(0.17 * sin(z), x, 0.16 * cos(x));
    }
    // Distant flanks frame the playable slopes.
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4,
        x = i % 3 === 0 ? 104 * sin(a) : Math.sign(cos(a)) * 104,
        z = i % 3 === 0 ? -102 : 84 * sin(a);
      stone(x, z, 10 + rng() * 9, 4 + rng() * 10, i % 3 ? 0x628996 : 0x779995);
    }
    for (let i = 0; i < 35; i++) {
      const x = 49 + cos(i * 2.4) * (12 + rng() * 19),
        z = -64 + sin(i * 2.4) * (9 + rng() * 15);
      if (!clear(x, z, 5)) continue;
      const r = 1.6 + rng() * 2.7;
      stone(x, z, r, 2 + rng() * 7, i % 2 ? 0xc3b79c : 0x9c998b);
      walls.push([x, z, r * 0.83, r * 0.83]);
    }
    for (let i = 0; i < 550; i++) {
      const x = rng() * 189 - 94,
        z = rng() * 164 - 91;
      if (
        max(abs(x), abs(z)) < 45 ||
        beach(x, z) > -14 ||
        stream.distance(x, z) < 2 ||
        !clear(x, z, 3)
      )
        continue;
      const forest = x < -35 && z < -10,
        blossom = hypot(x - 65, z - 4) < 24;
      if (!forest && !blossom && sin(x * 0.12) + cos(z * 0.16) < 0.86) continue;
      const y = height(x, z),
        s = 0.7 + 0.68 * rng();
      const stem = L(world, wood, x, y + 1.7 * s - 0.4, z, 0.24 * s, 4.2 * s);
      stem.userData.forest = true;
      // Splayed roots and sloped whorls share the trunk material and sight mask.
      for(let j=0;j<5;j++){
        const a=i*1.87+j*2.4;
        const root=shape(world,treeStem,wood,x+.32*s*cos(a),y+.105*s,z+.32*s*sin(a),.14*s,.85*s,.16*s);
        root.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(cos(a),-.48,sin(a)).normalize());
        root.userData.forest=true;
        const arm=shape(world,treeStem,wood,x+.59*s*cos(a),y+(2.06+.24*j)*s,z+.59*s*sin(a),.117*s,1.68*s,.117*s);
        arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(cos(a),.62,sin(a)).normalize());
        arm.userData.forest=true;
      }
      walls.push([x, z, 0.55, 0.55]);
      if (blossom) {
        for (let n = 0; n < 5; n++) {
          const o = shape(
            world,
            foliage,
            n % 2 ? 0xf5969e : 0xffc5bf,
            x + 1.29 * s * cos(n * 2.4),
            y + (3.4 + 0.36 * n) * s,
            z + 1.29 * s * sin(n * 2.4),
            1.86 * s,
            1.36 * s,
            1.72 * s,
          );
          o.rotation.y = i * 1.87 + n * 2.4;
          o.rotation.z = 0.09 * sin(i * 4 + n);
          o.userData.forest = true;
        }
      } else {
        for (let n = 0; n < 3; n++) {
          for(let j=0;j<5;j++){
            const a=i*1.87+n+j*2.4, reach=(1.46-.29*n)*s;
            const bough=shape(world,twig,[0x335d47,0x50734a,0x75934e][n],
              x+reach*cos(a),y+(2.62+1.27*n+.22*cos(i+j))*s,z+reach*sin(a),
              reach*.69,.45*s,reach*.49);
            bough.rotation.set(0,-a,.25*sin(j+i),'YXZ');
            bough.userData.forest=true;
          }
          const r = (1.99 - n * 0.4) * s;
          const o = shape(
            world,
            pine,
            [0x335d47, 0x50734a, 0x75934e][n],
            x,
            y + (4.07 + n * 1.27 + .17*sin(i+n)) * s,
            z,
            r,
            3.42 * s,
            r,
          );
          o.rotation.y = i * 1.87 + n * 2.4;
          o.rotation.z = 0.09 * sin(i * 4 + n);
          o.userData.forest = true;
        }
      }
    }
    for (let i = 0; i < 1050; i++) {
      const x = rng() * 194 - 97,
        z = rng() * 178 - 94;
      if (
        max(abs(x), abs(z)) < 41 ||
        stream.distance(x, z) < 0.75 ||
        beach(x, z) > -2 ||
        !clear(x, z, 1.6)
      )
        continue;
      const s = 0.18 + rng() * 0.53;
      if (i % 4 === 0 || beach(x, z) > -10) stone(x, z, s, s * 0.8, 0xada283);
      else
        for (let n = 0; n < 3; n++)
          shape(
            world,
            twig,
            n ? 0x91a343 : 0x6a883f,
            x + n * 0.18,
            height(x, z) + s * 0.16,
            z,
            s * 0.15,
            s * 0.57,
            s * 0.26,
          ).rotation.z = 0.61 - n * 0.61;
    }
    // Low clusters leave the ridge lines legible from the village.
    for (let i = 0; i < 150; i++) {
      const x = sin(i * 7.5) * 88,
        z = cos(i * 4.19) * 72;
      if (
        max(abs(x), abs(z)) < 42 ||
        !clear(x, z, 2.3) ||
        stream.distance(x, z) < 1.6 ||
        beach(x, z) > -12
      )
        continue;
      for (let n = 0; n < 7; n++) {
        const u = x + sin(n * 2.42) * 0.23 * n,
          v = z + cos(n * 2.42) * 0.21 * n,
          h = height(u, v);
        shape(
          world,
          twig,
          n % 2 ? 0x809941 : 0x97ab48,
          u,
          h + 0.073,
          v,
          0.16,
          0.2,
          0.14,
        ).rotation.z = 0.43 * cos(n);
        if (n % 3 === 0)
          shape(
            world,
            twig,
            i % 2 ? 0xffca49 : milk,
            u,
            h + 0.28,
            v,
            0.08,
            0.076,
            0.08,
          );
      }
    }
    // Coastal wayfinding landmark with a stone footing and lantern gallery.
    const tower = group(world, 55, height(55, 73), 73);
    walls.push([55, 73, 2.32, 2.32]);
    L(tower, 0x806f5d, 0, -0.18, 0, 2.42, 1.53);
    for (let j = 0; j < 4; j++) {
      const r = 2.01 - 0.221 * j;
      shape(
        tower,
        new T.CylinderGeometry(r - 0.221, r, 2.42, 24),
        j % 2 ? 0xbb462e : 0xffecc1,
        0,
        1.78 + j * 2.4,
        0,
        1,
        1,
        1,
      );
    }
    B(tower, wood, 0, 1.36, -1.94, 1.02, 1.93, 0.23);
    E(tower, wood, 0, 2.29, -1.88, 0.51, 0.44, 0.13);
    E(tower, 0xffbd43, 0.31, 1.36, -2.09, 0.077);
    for (const y of [3.88, 6.18, 8.55]) {
      const r = 2.06 - y * 0.09;
      E(tower, dark, 0, y, -r, 0.38, 0.38, 0.14);
      E(tower, 0xffb53b, 0, y, -r - 0.061, 0.27, 0.27, 0.12);
    }
    L(tower, dark, 0, 10.24, 0, 1.88, 0.3);
    L(tower, 0xffb53b, 0, 11.14, 0, 1.01, 1.53);
    for (let i = 0; i < 12; i++) {
      const t = (i * PI) / 6;
      L(tower, dark, sin(t) * 1.71, 10.78, cos(t) * 1.71, 0.048, 0.88);
      if (i % 2 === 0)
        L(tower, wood, sin(t) * 1.06, 11.1, cos(t) * 1.06, 0.09, 1.58);
    }
    shape(
      tower,
      new T.TorusGeometry(1.71, 0.059, 6, 24),
      dark,
      0,
      11.21,
      0,
      1,
      1,
      1,
    ).rotation.x = PI / 2;
    shape(tower, cone, 0xb84229, 0, 12.5, 0, 1.64, 1.35, 1.64);
    E(tower, 0xe7ae4f, 0, 13.22, 0, 0.18);
    for (let i = 0; i < 68; i++) {
      const x = 87 * sin(i * 2.41),
        z = coast(x) + 3 + 8 * sin(i * 0.74);
      if (abs(x + 6) < 6 || sin(x * 0.32) < 0) continue;
      const r = 0.25 + 0.8 * (1 + cos(i * 4));
      shape(
        world,
        rock,
        i % 2 ? 0x927e6b : 0xb4a17f,
        x,
        -0.31,
        z,
        r,
        r * 0.71,
        r * 0.82,
      ).rotation.y = i;
    }
    // Shaded rock ledges, small gravel fans and moss by the cascade.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 22; j++) {
        const z = -78 + j * 0.69,
          x = stream.edge(z, side) + side * (0.23 * sin(j * 2.3));
        const r = 0.18 + 0.43 * (1 + cos(j * 1.77));
        stone(x, z, r, r * 0.64, j % 2 ? 0x859266 : 0xb4a389);
      }
      for (let j = 0; j < 12; j++) {
        const x = -6 + side * (4.2 + j * 1.42),
          z = -77.7 + sin(j * 1.92);
        const r = 1.45 + 0.64 * sin(j * 3.42 + side);
        stone(x, z, r, 1.16 * r, j % 3 ? 0x718047 : 0x878575);
        if (j % 3 === 1)
          shape(
            world,
            pine,
            0x50734a,
            x,
            height(x, z) + 2.2,
            z,
            1.22,
            4.66,
            1.22,
          ).userData.forest = true;
      }
    }
    // The waterfall is fed by a split rock shelf above the north pool.
    for (let i = -5; i <= 5; i++) {
      const x = -6 + i * 3.5;
      stone(
        x,
        -84 + cos(i) * 1.5,
        4.7,
        10 + 3 * abs(sin(i * 2.4)),
        i % 2 ? 0x817f73 : 0x999784,
      );
      if (abs(i) > 0) stone(x, -80, 2.6, 4 + abs(i) * 0.55, 0x74856a);
    }
    const uniforms = { t: time, tint: waterTint };
    const animated = (geometry, code) => {
      const mat = new T.ShaderMaterial({
        uniforms,
        side: T.DoubleSide,
        vertexShader: `varying vec3 p;varying vec2 st;void main(){st=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float t;uniform vec3 tint;varying vec3 p;varying vec2 st;
       void main(){${code}
       gl_FragColor=vec4(col*tint,1.);
       #include <colorspace_fragment>
       }`,
      });
      S.add(new T.Mesh(geometry, mat));
    };
    const falls = new T.PlaneGeometry(1, 1, 22, 24),
      v = falls.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const u = v.getX(i),
        f = v.getY(i) + 0.5;
      v.setXYZ(
        i,
        -6 + u * (4.7 - 1.4 * f),
        f * 10.15 - 0.18,
        -77.85 - 2.68 * f ** 3 + 0.08 * cos(u * 34),
      );
    }
    animated(
      falls,
      `float f=sin(p.x*16.+sin(p.x*5.)+.25*sin(t*3.+p.y));
     float streak=sin(p.y*3.+t*10.+sin(p.x*24.)*3.);
     vec3 col=mix(vec3(.22,.64,.68),vec3(.92,1.,.98),.48+.21*f+.1*streak+.23*pow(st.y,6.));`,
    );
    for (let i = 0; i < 32; i++)
      E(
        world,
        0xe0f6eb,
        -6 + 2.3 * sin(i * 2.4),
        -0.12,
        -77.85 + 0.39 * cos(i),
        0.39,
        0.19 + rng() * 0.27,
        0.45,
      );
    // Sea and foam follow the same shoreline as the sand and walkable boundary.
    const sea = new T.PlaneGeometry(1, 1, 480, 1),
      pos = sea.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) * 254;
      pos.setXYZ(i, x, -0.147, coast(x) + (pos.getY(i) < 0 ? 109 : -0.4));
    }
    animated(
      sea,
      `float d=(1.-st.y)*109.4-.4;
      float w=sin(.84*p.x+sin(.47*p.x)+p.z*4.+t*1.72)+.42*cos(2.9*p.x-p.z*8.-t);
      vec3 col=mix(vec3(.19,.7,.57),vec3(.035,.26,.42),smoothstep(-1.,13.,d+.3*w));
      col+=.024*w+.24*smoothstep(1.29,1.45,w);
      float lip=d+.12*w+.32*sin(t*1.7+p.x*.37);
      col+=vec3(.56,.43,.41)*(1.-smoothstep(.07,.24,abs(lip-.52)));
      col=mix(col,vec3(.72,.85,.88),smoothstep(22.,77.,d));`,
    );
  }
  return { height, inside, paint, build, clear, coast };
}
