// A03 lighting study. The live game never loads this module.
(() => {
  const q = new URLSearchParams(location.search);
  let enabled = q.get("look") !== "old",
    hour = 7.5;
  const hemi = S.children.find((o) => o.isHemisphereLight);
  let n = 637;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  // Paint broad colour masses and tapering dry brush marks once, in terrain UVs.
  const ground = document.createElement("canvas");
  ground.width = ground.height = 3072;
  const ctx = ground.getContext("2d");
  ctx.drawImage(map.image, 0, 0);
  ctx.translate(1536, 1536);
  ctx.scale(12, 12);
  for (let i = 0; i < 18500; i++) {
    const x = random() * 36 - 18,
      z = random() * 32 - 18,
      d = road(x, z);
    const path = d < 0,
      edge = abs(d) < 0.33;
    const scale = i < 1600 ? 0.45 : edge ? 0.15 : 0.076;
    const hue =
      sin(x * 1.5 + z * 0.6) + cos(z * 2.4 - x * 0.7) + random() * 0.65;
    ctx.fillStyle = path
      ? hue > 0.45
        ? "#ffe4a94a"
        : "#a24a2238"
      : hue > 0.6
        ? "#ecd34d52"
        : hue < -0.3
          ? "#16594357"
          : "#85a63e48";
    ctx.beginPath();
    ctx.ellipse(
      x,
      z,
      scale * (0.35 + random() * 1.65),
      scale * (0.12 + random() * 0.22),
      0.36 * sin(x + z) + random() * 0.28,
      0,
      2 * PI,
    );
    ctx.fill();
  }
  const painted = new T.CanvasTexture(ground);
  painted.anisotropy = 8;
  painted.colorSpace = T.SRGBColorSpace;
  const grass = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  grass.onBeforeCompile = (s) => {
    grassMat.onBeforeCompile(s);
    s.vertexShader = s.vertexShader.replace(
      "#include <beginnormal_vertex>",
      "vec3 objectNormal=vec3(.12,1.,.16);",
    );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=diffuseColor.rgb*.14;\n#include <opaque_fragment>",
    );
  };
  // Clumps of tapered blades share the meadow wind and receive the same shadows.
  const tips = [],
    shades = [];
  for (let i = 0; i < 3200; i++) {
    const x = random() * 14 - 6,
      z = random() * 14 - 3;
    if (
      stream.distance(x, z) < 0.22 ||
      road(x, z) < 0.08 ||
      road(x, z) > 1.7 ||
      (x > 2.5 && z < 3.8 && z > -0.3)
    )
      continue;
    const size = 0.16 + 0.17 * sin(x * 3 - z) * cos(z * 1.7) + 0.07 * random();
    for (let j = 0; j < 6; j++) {
      const a = random() * 6.28,
        w = 0.012 + 0.03 * random(),
        h = size * (0.5 + 0.72 * random());
      const u = x + 0.12 * cos(a),
        v = z + 0.12 * sin(a);
      tips.push(
        u - w,
        -0.01,
        v,
        u + w,
        -0.01,
        v + 0.02,
        u + 0.13 * cos(a) + 0.07,
        h,
        v + 0.16 * sin(a),
      );
      shades.push(
        0.066,
        0.12,
        0.034,
        0.1,
        0.14,
        0.032,
        0.38 + random() * 0.29,
        0.55 + random() * 0.18,
        0.09,
      );
    }
  }
  const blades = new T.BufferGeometry();
  blades.setAttribute("position", new T.Float32BufferAttribute(tips, 3));
  blades.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  const fringe = new T.Mesh(blades, grass);
  fringe.receiveShadow = true;
  const patch = new T.Group(),
    extra = new T.Group();
  S.add(extra);
  extra.add(fringe);
  // Asymmetric islands. Leave the lane, bridge approaches and crop beds clear.
  for (const [x, z, rx, rz, count] of [
    [2.25, 8.4, 0.9, 1.22, 26],
    [1.66, 6.45, 0.45, 0.51, 8],
    [3.7, 5.1, 1.4, 0.65, 17],
    [-2.32, 4.4, 0.74, 1.7, 18],
    [8, -3, 1.6, 0.8, 26],
    [-9.8, 3.5, 0.9, 1.4, 20],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = random() * 6.28,
        r = Math.sqrt(random()),
        u = x + rx * r * cos(a),
        v = z + rz * r * sin(a);
      if (road(u, v) < 0.16 || stream.distance(u, v) < 0.4) continue;
      const h = 0.24 + random() * 0.48 + 0.23 * (1 - r),
        f = random();
      L(patch, green, u, h * 0.5, v, 0.012, h);
      for (const sign of [-1, 1]) {
        const leaf = E(
          patch,
          f > 0.6 ? 0x859537 : 0x476938,
          u + 0.07 * sign,
          h * (0.4 + 0.14 * sign),
          v,
          0.133,
          0.035,
          0.055,
        );
        leaf.rotation.z = sign * 0.63;
        leaf.rotation.y = sign * a * 0.35;
      }
      bloom(
        patch,
        u,
        h,
        v,
        f < 0.36
          ? 0xfff6df
          : f < 0.61
            ? 0xfa8565
            : f < 0.82
              ? 0xffbb31
              : 0xffc1aa,
        0.073 + random() * 0.092,
        (random() - 0.5) * 2.4,
      );
    }
  }
  patch.updateMatrixWorld();
  const buckets = new Map();
  patch.traverse((o) => {
    if (!o.isMesh) return;
    const k = o.geometry.id + ":" + o.material.id;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  });
  for (const items of buckets.values()) {
    const o = items[0],
      mesh = new T.InstancedMesh(o.geometry, o.material, items.length);
    items.forEach((item, i) => mesh.setMatrixAt(i, item.matrixWorld));
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    extra.add(mesh);
  }
  // Tint plaster and clay separately from the structural beams.
  const colors = [
    [0xffdfa4, 0xffd391],
    [0xa64426, 0xbe4221],
    [wood, 0x82412b],
    [green, 0x527638],
    [dark, 0x492c26],
  ];
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;bottom:11%;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:5px;background:#332616c9;border-radius:24px;white-space:nowrap;z-index:3";
  document.body.append(panel);
  function button(label, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = "padding:7px 10px;font-size:13px";
    b.onclick = () => {
      fn();
      b.blur();
    };
    panel.append(b);
    return b;
  }
  const old = button("V5.4", () => switchLook(false)),
    fresh = button("V6.0", () => switchLook(true));
  function switchLook(v) {
    enabled = v;
    extra.visible = v;
    field.map = v ? painted : map;
    meadow.material = v ? grass : grassMat;
    for (const [key, col] of colors) mats[key]?.color.set(v ? col : key);
    old.classList.toggle("on", !v);
    fresh.classList.toggle("on", v);
  }
  const times = [7.5, 12, 16.8],
    cn = ["清晨", "正午", "傍晚"],
    en = ["Morning", "Noon", "Dusk"];
  const time = button("", () => (hour = times[(times.indexOf(hour) + 1) % 3]));
  const reset = button("", () => {
    if (inside || mode || trip || atlas.dialog.open) return;
    bunny.position.set(0, 0, 8);
    bunny.rotation.y = 0;
    pitch = 0.077;
    yaw = 0.14;
    zoom = 5.6;
    boom = Infinity;
  });
  studyFrame = () => {
    panel.hidden = inside || !!mode || !!trip;
    panel.style.display = panel.hidden ? "none" : "flex";
    time.textContent = (D.en ? en : cn)[times.indexOf(hour)];
    reset.textContent = tr("复位", "Reset");
    if (!enabled) return;
    const dusk = hour > 16;
    S.fog.density = dusk ? 0.013 : 0.0098;
    S.fog.color.set(dusk ? 0xffc690 : 0xb8d8ce);
    sky.material.color.set(dusk ? 0xffc18c : 0xfff1db);
    hemi.color.set(0xb8dafa);
    hemi.groundColor.set(0xf8b079);
    hemi.intensity = 1.08;
    fill.color.set(0x9ac0ed);
    fill.intensity = 0.43;
    sun.color.set(dusk ? 0xffaa61 : 0xffdfa1);
    sun.intensity = dusk ? 3.1 : 2.95;
    field.color.set(0xfff4d4);
    grass.color.set(0xf3efaa);
    leafMat.emissiveIntensity = 0.4;
    mats[0xffb53b].emissiveIntensity = 1.5;
  };
  const originalWeather = weather;
  weather = (dt, t, p) => {
    D.clock = (hour - 6) * 120;
    originalWeather(0, t, p);
    if (inside) panel.style.display = "none";
  };
  D.volume = 0;
  D.clock = (hour - 6) * 120;
  switchLook(enabled);
  begin.click();
  reset.click();
})();
