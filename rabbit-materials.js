// Optional material pass shared by the studio and GLB exporter.
function dressRabbit(rabbit) {
  const T = THREE,
    pairs = [],
    cloth = [],
    fuzz = [],
    tau = 2 * Math.PI;
  let seed = 1709;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function sheet(w, h, paint, linear = false) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    if (!linear) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  // Periodic height fields. Bake tangent-space normals for glTF as well as WebGL.
  function surface(w, h, fn, power) {
    const field = new Float32Array(w * h);
    const get = (x, y) => field[((y + h) % h) * w + ((x + w) % w)];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) field[y * w + x] = fn(x, y);
    function raster(normal) {
      return sheet(
        w,
        h,
        (c) => {
          const im = c.createImageData(w, h),
            data = im.data;
          for (let y = 0, i = 0; y < h; y++)
            for (let x = 0; x < w; x++, i += 4) {
              const a = power * (get(x - 1, y) - get(x + 1, y)),
                b = power * (get(x, y + 1) - get(x, y - 1)),
                k = 127 / Math.hypot(a, b, 1);
              if (normal) {
                data[i] = 128 + a * k;
                data[i + 1] = 128 + b * k;
                data[i + 2] = 128 + k;
              } else data[i] = data[i + 1] = data[i + 2] = 234 + get(x, y);
              data[i + 3] = 255;
            }
          c.putImageData(im, 0, 0);
        },
        normal,
      );
    }
    return { map: raster(false), normalMap: raster(true) };
  }
  const weave = surface(
    1024,
    512,
    (x, y) => {
      const u = (tau * x) / 8 + 0.14 * Math.sin((y * tau) / 128),
        v = (tau * y) / 8 + 0.15 * Math.sin((x * tau) / 64);
      return (
        7 * Math.cos(u) +
        6 * Math.cos(v) +
        4 * Math.sin(0.5 * u) * Math.sin(0.5 * v) +
        12 * (rand() - 0.5) +
        2 * Math.sin((x * tau) / 32)
      );
    },
    0.012,
  );
  const linen = sheet(1024, 512, (c) => {
    c.drawImage(weave.map.image, 0, 0);
    for (const y of [448, 453, 70]) {
      c.strokeStyle = "#44362677";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(1024, y);
      c.stroke();
    }
    c.lineWidth = 2.5;
    c.setLineDash([8, 8]);
    c.strokeStyle = "#fff8da";
    c.beginPath();
    c.moveTo(0, 442);
    c.lineTo(1024, 442);
    c.stroke();
  });
  const noise = Array.from({ length: 64 * 64 }, () => rand() - 0.5);
  function cell(x, y) {
    return noise[(x & 63) + 64 * (y & 63)];
  }
  function mottling(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    return (
      (1 - b) * ((1 - a) * cell(i, j) + a * cell(i + 1, j)) +
      b * ((1 - a) * cell(i, j + 1) + a * cell(i + 1, j + 1))
    );
  }
  const leather = surface(
    512,
    512,
    (x, y) =>
      19 * mottling(x / 8, y / 8) +
      27 * mottling(x / 32, y / 32) +
      13 * (rand() - 0.5) +
      5 * Math.sin((tau * y) / 4 + 4 * mottling(x / 4, y / 4)),
    0.021,
  );
  const down = surface(
    512,
    256,
    (x, y) => 20 * mottling(x / 2, y / 4) + 12 * (rand() - 0.5),
    0.011,
  );
  const flap = sheet(512, 512, (c) => {
    c.drawImage(leather.map.image, 0, 0);
    for (const [offset, width, color, dash] of [
      [0.009, 8, "#48210b77", []],
      [0.017, 3, "#ffdd9c88", []],
      [0.035, 4, "#502001aa", [10, 8]],
      [0.036, 2.5, "#ffe1a5", [10, 8]],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.setLineDash(dash);
      c.beginPath();
      c.roundRect(
        offset * 512,
        512 - (0.457 - offset) * 512,
        (0.872 - offset * 2) * 512,
        (0.457 - offset * 2) * 512,
        (0.096 - offset) * 512,
      );
      c.stroke();
    }
  });
  const brass = sheet(128, 128, (c, w, h) => {
    c.fillStyle = "#ffdf94";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      c.fillStyle = rand() > 0.5 ? "#fffbed44" : "#9b510d33";
      c.fillRect(rand() * w, rand() * h, rand() * 46, 0.8);
    }
  });
  // Vary the tips and growth direction along the profile. Leave the face clear.
  function coat(o) {
    const g = o.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv,
      idx = g.index.array;
    const verts = [],
      colors = [],
      normals = [];
    const vec = (attr, i) => new T.Vector3().fromBufferAttribute(attr, i);
    for (let k = 0; k < 27500; k++) {
      const j = 3 * Math.floor((rand() * idx.length) / 3),
        a = idx[j],
        b = idx[j + 1],
        d = idx[j + 2],
        u = uv.getX(a),
        v = uv.getY(a);
      if (
        v < 0.045 ||
        v > 0.97 ||
        (Math.abs(u - 0.5) < 0.166 && v > 0.186 && v < 0.707)
      )
        continue;
      const f = Math.sqrt(rand()),
        r = rand();
      const q = vec(p, a)
        .multiplyScalar(1 - f)
        .addScaledVector(vec(p, b), f * r)
        .addScaledVector(vec(p, d), f * (1 - r));
      const normal = vec(n, a),
        tangent = new T.Vector3(normal.z, 0, -normal.x).normalize(),
        slope = normal.clone().cross(tangent);
      const base = q.clone().addScaledVector(normal, -0.001);
      const end = q
        .clone()
        .addScaledVector(normal, 0.004 + 0.008 * rand())
        .addScaledVector(slope, -0.011 - 0.016 * rand())
        .addScaledVector(tangent, 0.013 * (rand() - 0.5));
      const width = 0.001 + 0.0015 * rand(),
        color = 0.83 + 0.17 * rand();
      for (const pt of [
        base.clone().addScaledVector(tangent, -width),
        base.addScaledVector(tangent, width),
        end,
      ]) {
        normals.push(...normal.toArray());
        verts.push(...pt.toArray());
        colors.push(color, color * 0.86, color * 0.64);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    geo.setIndex(
      Array.from({ length: verts.length / 3 }, (_, i) =>
        i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i,
      ),
    );
    const fringe = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    );
    fringe.name = "PeachFuzz";
    fuzz.push(fringe);
    o.add(fringe);
  }
  const meshes = [];
  rabbit.root.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  for (const o of meshes) {
    const old = o.material,
      id = old.color.getHex(),
      m = old.clone();
    if (id === 0xffefd1 || id === 0xffffff || id === 0xd95936) {
      m.name = "Brushed fleece";
      m.roughness = 0.96;
      m.normalMap = down.normalMap;
      m.normalScale.setScalar(0.62);
      if (id !== 0xffffff) m.map = down.map;
      if (old.map.image.width === 2048) coat(o);
    } else if (id === 0x939c79 || id === 0x647561) {
      m.name = "Washed linen";
      Object.assign(m, weave);
      m.roughness = 0.96;
      m.normalScale.setScalar(0.49);
      if (o.parent.name === "Spine" && o.geometry.attributes.color)
        m.map = linen;
      if (id === 0x939c79) cloth.push(m);
    } else if (id === 0xad5028 || id === 0x70331e) {
      m.name = "Saddle leather";
      Object.assign(m, leather);
      m.roughness = 0.58;
      if (
        o.geometry.type === "ExtrudeGeometry" &&
        Math.abs(o.position.x + 0.436) < 0.001
      )
        m.map = flap;
    } else if (id === 0xffbc48) {
      m.name = "Antique brass";
      m.map = brass;
      m.color.setHex(0xffcc7f);
      m.metalness = 0.48;
      m.roughness = 0.29;
      m.emissive.setHex(0x572809);
    } else continue;
    pairs.push([o, old, m]);
  }
  function finish(on) {
    for (const [o, base, rich] of pairs) o.material = on ? rich : base;
    for (const o of fuzz) o.visible = on;
  }
  const dye = rabbit.blue,
    ao = rabbit.ao;
  rabbit.blue = (v) => {
    dye(v);
    for (const m of cloth) m.color.setHex(v ? 0x628ca2 : 0x939c79);
  };
  rabbit.ao = (v) => {
    ao(v);
    for (const [, base, rich] of pairs) {
      rich.vertexColors = base.vertexColors;
      rich.needsUpdate = true;
    }
  };
  finish(true);
  rabbit.finish = finish;
  rabbit.version = "V3.0";
  return rabbit;
}
