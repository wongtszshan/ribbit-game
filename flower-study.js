// V6.3 · living meadow. All coordinates in metres. Static indexed surfaces share
// a root per plant so the wind and contact deformation also work in the shadow pass.
(() => {
  let seed = 1307;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TAU = 2 * PI,
    vec = (x, y, z) => new V(x, y, z),
    up = vec(0, 1, 0),
    radial = (a) => vec(cos(a), 0, sin(a));
  const tint = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const pos = [],
    col = [],
    roots = [],
    tri = [];
  let origin;
  function grid(n, m, point) {
    const start = pos.length / 3;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, c] = point(i / n, j / m);
        pos.push(p.x, p.y, p.z);
        col.push(c.r, c.g, c.b);
        roots.push(origin.x, origin.z);
        if (i * j) {
          const k = start + i * (m + 1) + j;
          tri.push(k - m - 2, k - 1, k, k - m - 2, k, k - m - 1);
        }
      }
  }
  function bead(center, r, h, color, axis = up, steps = 8) {
    const rotation = new T.Quaternion().setFromUnitVectors(up, axis);
    grid(4, steps, (t, u) => {
      const a = PI * t,
        v = radial(u * TAU).multiplyScalar(r * sin(a));
      v.y = -h * cos(a);
      return [
        v.applyQuaternion(rotation).add(center),
        new T.Color(color).multiplyScalar(0.58 + 0.52 * t),
      ];
    });
  }
  // Folded blades. Width, tip droop, ribs and serration differ by species.
  function leaf(p, a, length, width, rise, drop, type) {
    const dir = radial(a),
      side = radial(a + PI / 2),
      bend = (rnd() - 0.5) * length * 0.52;
    const tip = [0xb4c74e, 0x92b446, 0xd7ce69, 0x89ad47, 0xa8c96a, 0xe3c65c][
      type
    ];
    grid(width < 0.023 ? 3 : 6, width < 0.023 ? 2 : 4, (t, u) => {
      const k = u * 2 - 1,
        w =
          width *
          Math.pow(sin(PI * t), type === 3 ? 0.51 : 0.82) *
          (type === 4 ? 1 + 0.27 * cos(t * 6 * PI) : 1);
      const v = p
        .clone()
        .addScaledVector(dir, t * length)
        .addScaledVector(side, k * w + bend * t * t);
      v.y += rise * t - drop * t * t + abs(k) * w * 0.35;
      return [
        v,
        tint(0x254b32, tip, t * 0.94).multiplyScalar(
          k === 0 ? 1.18 : k < 0 ? 0.86 : 1,
        ),
      ];
    });
  }
  function stalk(base, end, r, a) {
    const curve = new T.QuadraticBezierCurve3(
      base,
      base.clone().lerp(end, 0.52).addScaledVector(radial(a), 0.088),
      end,
    );
    grid(7, 6, (t, u) => [
      curve.getPoint(t).addScaledVector(radial(TAU * u), r * (1 - 0.56 * t)),
      tint(0x355b2c, 0xb4b944, t),
    ]);
    return curve;
  }
  function head(p, a, size, cosmos, stage) {
    const normal = radial(a)
      .multiplyScalar(stage === 2 ? 0.85 : 0.32 + rnd() * 0.55)
      .add(up)
      .normalize();
    const rot = new T.Quaternion().setFromUnitVectors(up, normal);
    const at = (x, y, z) => vec(x, y, z).applyQuaternion(rot).add(p);
    const flower = cosmos ? [0xff846c, 0xffaec0, 0xed5f68][stage] : 0xfff8db;
    bead(at(0, -size * 0.105, 0), size * 0.29, size * 0.19, 0x779132, normal);
    if (stage === 0 && !cosmos) {
      bead(at(0, size * 0.12, 0), size * 0.205, size * 0.29, 0xffeac2, normal);
      return;
    }
    const count = cosmos ? 8 : 13,
      phase = rnd() * TAU;
    for (let i = 0; i < count; i++) {
      const b = phase + (TAU * i) / count,
        s = sin(b),
        c = cos(b),
        len = 0.85 + rnd() * 0.23,
        lift = rnd() * 0.21 + (stage === 1 && !cosmos ? 0.68 : 0);
      grid(5, 4, (t, u) => {
        const k = u * 2 - 1,
          w = (cosmos ? 0.398 : 0.187) * Math.pow(sin(PI * t * 0.87), 0.58) * k;
        const d =
          0.13 +
          t * len -
          (cosmos && t === 1 ? 0.034 * cos(k * PI) : 0.063 * k * k * t);
        const h =
          0.035 +
          0.13 * sin(t * PI) +
          lift * t * t +
          0.051 * k * k * t +
          0.028 * sin(i) * t -
          0.13 * t * t * t;
        const v = at(size * (d * c - w * s), size * h, size * (d * s + w * c));
        return [
          v,
          tint(
            cosmos ? 0xb83146 : 0xf2b856,
            flower,
            min(1, t * 1.75),
          ).multiplyScalar(0.94 + 0.08 * u + 0.06 * t),
        ];
      });
    }
    bead(
      at(0, size * 0.08, 0),
      size * 0.287,
      size * 0.169,
      0xe48a18,
      normal,
      12,
    );
    for (let j = 0; j < 12; j++) {
      const b = j * 2.4,
        r = size * 0.24 * Math.sqrt(j / 12);
      bead(
        at(r * cos(b), size * (0.24 - (0.056 * j) / 12), r * sin(b)),
        size * 0.046,
        size * 0.048,
        j % 3 ? 0xffcf38 : 0xffb220,
        normal,
        4,
      );
    }
  }
  function plant(x, z, kind) {
    origin = vec(x, -0.009, z);
    const cosmos = kind >= 5,
      a = rnd() * TAU,
      h =
        [0.31, 0.43, 0.49, 0.56, 0.61, 0.49, 0.64, 0.55][kind] *
        (0.83 + rnd() * 0.37);
    const end = origin.clone().addScaledVector(radial(a), 0.045 + rnd() * 0.16);
    end.y = h;
    const stem = stalk(origin, end, 0.01, a + 2);
    for (let j = 0; j < 5; j++)
      leaf(
        origin,
        a + j * 2.4,
        0.11 + rnd() * 0.105,
        0.025 + rnd() * 0.022,
        0.2 + rnd() * 0.15,
        0.16,
        j % 2 ? 3 : 4,
      );
    for (let j = 0; j < 4; j++) {
      const v = stem.getPoint(0.2 + 0.143 * j),
        dir = a + j * 2.5;
      leaf(v, dir, 0.12 - 0.012 * j, cosmos ? 0.014 : 0.028, 0.124, 0.066, 4);
      if (cosmos)
        for (const s of [-1, 1])
          leaf(v, dir + s * 0.41, 0.081, 0.009, 0.091, 0.042, 1);
    }
    if (kind === 3 || kind === 4 || kind === 6) {
      const b = stem.getPoint(0.39),
        q = b.clone().addScaledVector(radial(a + 2.7), 0.14);
      q.y = h * 0.85;
      stalk(b, q, 0.006, a);
      head(q, a + 2, 0.081, false, kind === 3 ? 0 : 1);
    }
    head(end, a + 0.47, 0.082 + rnd() * 0.042, cosmos, kind % 5);
  }
  const plots = [
    [26.25, -1.17, 0.91, 0.83, 19],
    [24.63, -2.05, 0.96, 0.59, 12],
    [23.3, -0.84, 0.65, 0.58, 8],
    [26.65, -3.3, 0.9, 1.13, 15],
    [25.2, 2.98, 1.64, 0.73, 16],
    [31.8, -1.8, 1.03, 1.15, 16],
    [23.3, -4.65, 1.23, 0.88, 12],
  ];
  const painted = document.createElement("canvas");
  painted.width = painted.height = 1024;
  const c2 = painted.getContext("2d");
  c2.setTransform(64, 0, 0, 64, -19 * 64, 8 * 64);
  const stamps = [];
  for (const [x, z, w, d, count] of plots) {
    const fade = c2.createRadialGradient(x, z, 0, x, z, max(w, d) * 1.49);
    fade.addColorStop(0, "#214529eb");
    fade.addColorStop(0.58, "#416831a1");
    fade.addColorStop(1, "#80953b00");
    c2.fillStyle = fade;
    c2.fillRect(x - 3, z - 3, 6, 6);
    let done = 0;
    for (let j = 0; j < 300 && done < count; j++) {
      const a = rnd() * TAU,
        r = Math.sqrt(rnd()),
        u = x + cos(a) * w * r,
        v = z + sin(a) * d * r;
      if (
        trail(u, v) < 0.14 ||
        stamps.some(([px, pz]) => hypot(px - u, pz - v) < 0.22)
      )
        continue;
      plant(
        u,
        v,
        (done + [0, 2, 4, 1, 3, 5, 6][plots.findIndex((p) => p[0] === x)]) % 8,
      );
      stamps.push([u, v]);
      done++;
    }
    for (let j = 0; j < count * 11; j++) {
      const a = rnd() * TAU,
        r = Math.sqrt(rnd()) * 1.42,
        u = x + cos(a) * w * r,
        v = z + sin(a) * d * r;
      if (trail(u, v) < 0.008) continue;
      origin = vec(u, -0.008, v);
      const type = j % 6,
        height =
          [0.21, 0.32, 0.15, 0.29, 0.23, 0.41][type] * (0.55 + rnd() * 0.7);
      for (let k = 0; k < 4; k++)
        leaf(
          origin,
          a + 2.4 * k,
          0.047 + rnd() * [0.14, 0.07, 0.19, 0.12, 0.16, 0.08][type],
          0.009 + type * 0.0017,
          height,
          0.036 + rnd() * [0.09, 0.065, 0.056, 0.15, 0.102, 0.12][type],
          type,
        );
      if (j % 6 === 0)
        for (let k = 0; k < 5; k++)
          leaf(
            origin,
            k * 2.4,
            0.086 + rnd() * 0.078,
            [0.054, 0.034, 0.061][(j / 6) % 3],
            0.12,
            0.076,
            3 + ((j / 6) % 3),
          );
      c2.fillStyle = j % 3 ? "#dbb45436" : "#33522860";
      c2.beginPath();
      c2.ellipse(u, v, 0.033 + rnd() * 0.168, 0.028, a, 0, TAU);
      c2.fill();
    }
  }
  const moss = new T.CanvasTexture(painted);
  moss.colorSpace = T.SRGBColorSpace;
  moss.anisotropy = 4;
  const ground = new T.Mesh(
    new T.PlaneGeometry(16, 16),
    new T.MeshLambertMaterial({
      map: moss,
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -PI / 2;
  ground.position.set(27, 0.006, 0);
  ground.receiveShadow = true;
  const geo = new T.BufferGeometry();
  for (const [attr, array, size] of [
    ["position", pos, 3],
    ["color", col, 3],
    ["baseXZ", roots, 2],
  ])
    geo.setAttribute(attr, new T.Float32BufferAttribute(array, size));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  const phase = { value: 0 },
    contact = { value: new T.Vector2(-100, -100) };
  function sway(s) {
    s.uniforms.gust = phase;
    s.uniforms.paws = contact;
    s.vertexShader =
      "attribute vec2 baseXZ;uniform float gust;uniform vec2 paws;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
    vec3 transformed=position;
    vec2 away=baseXZ-paws;
    float dist=length(away);
    float h=max(0.,position.y);
    float wind=sin(2.2*baseXZ.x+baseXZ.y*1.4-gust*2.1)+.33*sin(gust*3.7+baseXZ.y*5.);
    vec2 bend=vec2(.13,.055)*wind*h+away/max(.035,dist)*.65*(1.-smoothstep(.06,.68,dist));
    transformed.xz+=h*bend;
    transformed.y-=h*dot(bend,bend)*.49;`,
      );
  }
  const mat = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 1,
  });
  mat.onBeforeCompile = (s) => {
    sway(s);
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
 outgoingLight+=diffuseColor.rgb*(.16+.25*edge)*vec3(1.,.89,.69);
 #include <opaque_fragment>`,
    );
  };
  const bed = new T.Mesh(geo, mat);
  bed.customDepthMaterial = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  bed.customDepthMaterial.onBeforeCompile = sway;
  bed.castShadow = bed.receiveShadow = true;
  S.add(ground, bed);
  const old = S.children.filter((o) => o.userData.oldBed);
  const panel = document.querySelector("body>div:last-of-type"),
    buttons = [...panel.children];
  for (const b of buttons) b.hidden = true;
  panel.style.bottom = "2.2%";
  const style = document.createElement("style");
  style.textContent = `
  body.macro header,body.macro footer,body.macro #locator,body.macro #use,body.macro #bearing{display:none!important}
  @media(max-width:1050px){body:not(.macro) #botany{bottom:auto!important;top:13%;max-width:72vw}}
  #botany button{padding:7px 8px!important}
  @media(max-width:500px){#botany button{font-size:11px!important;padding:6px!important}}
  `;
  panel.id = "botany";
  document.head.append(style);
  const add = (fn) => {
    const b = document.createElement("button");
    b.style.cssText = buttons[0].style.cssText;
    b.onclick = () => {
      fn();
      b.blur();
    };
    panel.append(b);
    return b;
  };
  let fresh = true,
    wind = true,
    view = 0;
  const look = add(() => {
      fresh = !fresh;
      toggle();
    }),
    breeze = add(() => (wind = !wind)),
    camera = add(() => {
      view = (view + 1) % 3;
      place();
    }),
    light = add(() => buttons[4].click()),
    reset = add(() => {
      view = 0;
      place();
    });
  function toggle() {
    for (const o of old) o.visible = !fresh;
    bed.visible = ground.visible = fresh;
  }
  function place() {
    if (mode || inside || trip) return;
    bunny.position.set(26.2, 0, 0.79);
    bunny.rotation.y = 0;
    studyFocus = view === 2 ? null : vec(26.18, 0.37, -1.12);
    yaw = view === 1 ? 0.54 : 0;
    pitch = [0.25, 0.55, 0.36][view];
    zoom = [1.67, 5.7, 4.65][view];
    boom = Infinity;
    bunny.visible = !studyFocus;
  }
  const previous = studyFrame;
  let lastTime = 0;
  studyFrame = () => {
    previous();
    if (
      studyFocus &&
      (step ||
        trip ||
        hypot(bunny.position.x - 26.2, bunny.position.z - 0.79) > 0.01)
    ) {
      studyFocus = null;
      bunny.visible = true;
      view = 2;
      zoom = 4.65;
      boom = Infinity;
    }
    document.body.classList.toggle("macro", !!studyFocus);
    compass.style.display = studyFocus ? "none" : "";
    if (wind) phase.value += min(0.1, clockU.value - lastTime);
    lastTime = clockU.value;
    contact.value.set(bunny.position.x, bunny.position.z);
    look.textContent = fresh
      ? tr("V6.3 · 看旧版", "V6.3 · Before")
      : tr("V6.2 · 看新版", "V6.2 · After");
    breeze.textContent = wind ? tr("微风", "Breeze") : tr("静止", "Still");
    camera.textContent =
      tr(["近看", "全景", "漫步"][view], ["Macro", "Wide", "Walk"][view]) +
      " ›";
    light.textContent = buttons[4].textContent;
    reset.textContent = tr("复位", "Reset");
  };
  toggle();
  place();
})();
