// V6.4. V6.3 parametric petals, split into shareable local-space templates.
function createBotany() {
  let pigment = null,
    cup = false,
    sunflower = false;
  let seed = 1307;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TAU = 2 * PI,
    vec = (x, y, z) => new T.Vector3(x, y, z),
    up = vec(0, 1, 0),
    radial = (a) => vec(cos(a), 0, sin(a));
  const tint = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  let pos = [],
    col = [],
    tri = [];
  let origin;
  function grid(n, m, point) {
    const start = pos.length / 3;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, c] = point(i / n, j / m);
        pos.push(p.x, p.y, p.z);
        col.push(c.r, c.g, c.b);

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
    const flower =
      pigment ?? (cosmos ? [0xff846c, 0xffaec0, 0xed5f68][stage] : 0xfff8db);
    bead(at(0, -size * 0.105, 0), size * 0.29, size * 0.19, 0x779132, normal);
    if (stage === 0 && !cosmos) {
      bead(at(0, size * 0.12, 0), size * 0.205, size * 0.29, 0xffeac2, normal);
      return;
    }
    const count = cup ? 6 : sunflower ? 17 : cosmos ? 8 : 13,
      phase = rnd() * TAU;
    for (let i = 0; i < count; i++) {
      const b = phase + (TAU * i) / count,
        s = sin(b),
        c = cos(b),
        len = 0.85 + rnd() * 0.23,
        lift = cup ? 1.08 : rnd() * 0.21 + (stage === 1 && !cosmos ? 0.68 : 0);
      grid(5, 4, (t, u) => {
        const k = u * 2 - 1,
          w =
            (cup ? 0.59 : cosmos ? 0.398 : 0.187) *
            Math.pow(sin(PI * t * 0.87), 0.58) *
            k;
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
      size * (sunflower ? 0.48 : 0.287),
      size * 0.169,
      sunflower ? 0x6e351a : 0xe48a18,
      normal,
      12,
    );
    if (cup) return;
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
    head(
      end,
      a + 0.47,
      sunflower ? 0.171 : 0.082 + rnd() * 0.042,
      cosmos,
      kind % 5,
    );
  }
  const cache = new Map();
  // A distant flower keeps its seeded height and petal colour, but drops the pollen and ribs.
  function distant(k) {
    if (k <= -20) {
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          side = radial(a + PI / 2),
          h = k === -20 ? 0.13 : k === -21 ? 0.22 : 0.32;
        grid(2, 1, (t, u) => [
          radial(a)
            .multiplyScalar(0.19 * t)
            .addScaledVector(side, (u - 0.5) * (0.082 - 0.076 * t))
            .addScaledVector(up, t * h),
          tint(0x385731, 0xabb64b, t),
        ]);
      }
      return;
    }
    const kind = k === 8 ? 4 : -k - 1,
      a = rnd() * TAU,
      h =
        [0.31, 0.43, 0.49, 0.56, 0.61, 0.49, 0.64, 0.55][kind] *
        (0.83 + rnd() * 0.37);
    const end = radial(a)
      .multiplyScalar(0.045 + rnd() * 0.16)
      .addScaledVector(up, h);
    const color =
      k === 8
        ? 0xffbc19
        : kind < 5
          ? 0xfff8db
          : [0xff846c, 0xffaec0, 0xed5f68][kind - 5];
    grid(2, 3, (t, u) => [
      end
        .clone()
        .multiplyScalar(t)
        .addScaledVector(radial(TAU * u), 0.011),
      new T.Color(0x689232),
    ]);
    const r = k === 8 ? 0.17 : kind === 0 ? 0.029 : 0.105;
    const rot = new T.Quaternion().setFromUnitVectors(
      up,
      radial(a + 0.47)
        .multiplyScalar(0.6)
        .add(up)
        .normalize(),
    );
    grid(2, 12, (t, u) => [
      radial(u * TAU)
        .multiplyScalar(r * t)
        .addScaledVector(up, r * 0.18 * (1 - t))
        .applyQuaternion(rot)
        .add(end),
      new T.Color(t === 0 ? 0xdb8926 : color),
    ]);
    for (let j = 0; j < 3; j++)
      grid(2, 1, (t, u) => [
        radial(j * 2.1)
          .multiplyScalar(0.14 * t)
          .addScaledVector(radial(j * 2.1 + PI / 2), (u - 0.5) * 0.061)
          .addScaledVector(up, t * 0.16),
        new T.Color(0x6f8b39),
      ]);
  }
  function template(k, low = false, stage = 3) {
    const key = k + ":" + low + ":" + stage;
    if (cache.has(key)) return cache.get(key);
    seed = 1307 + Math.abs(k) * 3271;
    pos = [];
    col = [];
    tri = [];

    pigment = k >= 0 ? crops[k][5] : null;
    cup = [7, 42, 55, 57].includes(k);
    sunflower = k === 8;
    origin = vec(0, -0.01, 0);
    if (low) distant(k);
    else if (k <= -20) {
      // A low rosette, a grass tuft or arching leaves for the understory.
      for (let j = 0; j < 9; j++) {
        const broad = k === -20;
        leaf(
          origin,
          j * 2.4,
          0.09 + rnd() * 0.16,
          broad ? 0.056 : 0.012 + rnd() * 0.017,
          (broad ? 0.18 : k === -21 ? 0.32 : 0.48) * (0.6 + rnd() * 0.54),
          0.12 + rnd() * 0.07,
          j % 6,
        );
      }
    } else if (k < 0) plant(0, 0, -1 - k);
    else if (k===8 && stage===3) plant(0,0,4);
    else {
      const is=(...ids)=>ids.includes(k), ripe=stage===3, early=stage===1,
        size=ripe?1:.53, color=tint(0x9db950,pigment,ripe?1:.34);
      function fan(base,n,len,width,height,type){
        for(let j=0;j<n;j++)
          leaf(base,j*2.4,len*(.7+.3*rnd()),width,height*(.8+.4*rnd()),height*(.21+.47*rnd()),type)
      }
      if(k>=40 || is(6,7,8,9)){
        // Stem length, inflorescence and blossom diameter per species.
        const [height,form,r]=[
          [.56,'spike',.048],[.43,'bells',.042],[.27,'cup',.11],[.34,'five',.12],
          [.67,'spike',.031],[.46,'cluster',.076],[.5,'cluster',.055],[.65,'star',.16],
          [.59,'double',.128],[.44,'double',.117],[.58,'double',.16],[.53,'bells',.067],
          [.4,'double',.104],[.51,'crest',.072],[.47,'double',.14],[.34,'bells',.051],
          [.49,'trumpet',.125],[.33,'cup',.097],[.38,'five',.13],[.61,'spray',.091]
        ][k-40] || [k===8?.78:k===7?.46:.51,k===7?'cup':k===9?'five':'ray',k===7?.153:.112]
        const narrow=is(7,40,42,44,55,56), end=vec(.065,height,0)
        fan(origin,early?4:7,.2,narrow?.025:.064,narrow?.42:.26,narrow?1:3)
        if(!early){
          const stem=stalk(origin,end,.015,1)
          for(let i=1;i<4;i++) leaf(stem.getPoint(i*.17),i*2.4,.114,.029,.09,.06,3)
          if(!ripe) bead(end,.042,.067,color)
          else if(form==='spike'||form==='crest'){
            for(let i=0;i<16;i++){
              const q=stem.getPoint(.68+i*.021).addScaledVector(radial(i*2.4),r*.78)
              bead(q,r*(1-i*.024),r*1.26,pigment)
            }
          }else if(form==='bells'||form==='spray'){
            for(let i=0;i<4;i++){
              const b=stem.getPoint(.58+i*.14), q=b.clone().add(vec(.105,.022,.05*cos(i*PI)))
              stalk(b,q,.006,0)
              if(form==='spray') head(q,i,r,true,1)
              else bead(q.addScaledVector(up,-r),r,r*1.32,pigment)
            }
          }else if(form==='cluster'){
            for(let i=0;i<8;i++)head(end.clone().addScaledVector(radial(i*2.4),.038*Math.sqrt(i)).addScaledVector(up,.075-.013*i),i*2.4,r,true,1)
          }else{
            cup=form==='cup'||form==='double'
            head(end,1,r,form==='five'||form==='star',1)
            if(form==='double')head(end.clone().addScaledVector(up,.04),1,r*.68,false,1)
            if(form==='trumpet')bead(end.clone().addScaledVector(up,.052),.049,.063,0xffad25)
          }
        }
      }else if(is(0,10,14,20,22,25,26,27)){
        const bulb=is(14,26,27), rootRadius=[.094,.138,.114,.123,.142,.108,.095,.057][[0,10,14,20,22,25,26,27].indexOf(k)]
        if(!early){
          bead(vec(0,.012,0),rootRadius*size,(bulb?.128:.176)*size,color)
          origin.y=.125*size
          if(is(10,26))for(let j=0;j<5;j++)bead(radial(j*TAU/5).multiplyScalar(rootRadius*size),size*.049,size*.085,color)
        }
        fan(origin,early?4:9,bulb?.13:.256,bulb?.018:k===0?.026:.063,bulb?.63:.42,bulb?1:is(0,25)?4:3)
      }else if(is(3,4,11,13,21,23,24,28,31,37)){
        const vine=is(4,31)
        fan(origin,early?5:11,vine?.345:.26,k===37?.028:.091,vine?.19:.405,is(28,13,21)?4:3)
        if(!early&&!is(24,28)){
          const q=vec(0,(k===37?.32:.163)*size,0)
          bead(q,.168*size,(k===37?.22:.16)*size,color)
          if(k===37) fan(q.clone().addScaledVector(up,.18*size),8,.123,.027,.23,1)
          else for(let j=0;j<10;j++){
            const b=q.clone().addScaledVector(radial(j*TAU/10),size*(vine?.107:.099))
            if(is(11,21)) b.y+=size*(.084+.022*sin(j*5))
            bead(b,size*(vine?.085:.071),size*(vine?.147:.097),k===31&&j%2?tint(color,0x245628,.46):color)
          }
        }
      }else{
        const tall=is(12,17,19,29,30,33,35,36,38), h=tall?.83:k===5?.32:.59,
          stem=stalk(origin,vec(.035,h,0),tall?.028:.017,2)
        for(let j=0;j<(early?5:9);j++){
          const a=j*2.4,b=stem.getPoint(.22+j*.094)
          leaf(b,a,is(17,38)?.31:.184,k===17?.038:.066,.166,.134,is(5,34)?4:3)
          if(early||j%3!==1)continue
          const long=is(2,12,15,16,17,19,38),rad=([.083,.068,.056,.06,.045,.032,.065,.079,.041,.051,.079,.045,.092,.043,.091,.086,.054,.073][[1,2,5,12,15,16,17,18,19,29,30,32,33,34,35,36,38,39].indexOf(k)]||.08)*size,
            len=long?.14*size:rad,axis=radial(a).multiplyScalar(.31).add(up).normalize(),
            q=b.clone().addScaledVector(radial(a),.091).addScaledVector(up,-len*.46)
          const top=q.clone().addScaledVector(axis,len)
          stalk(b,top,.008,a)
          bead(q,rad,len,color,axis)
          if(is(32,34,18,29,38))for(let i=0;i<(k===34?10:3);i++)
            bead(q.clone().addScaledVector(radial(i*2.4),rad*.95).addScaledVector(up,-i*rad*.35),rad*.78,len,color,axis)
          for(let i=0;i<3;i++)leaf(top,i*2.09,.046,.014,.021,.041,3)
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    geo.setIndex(tri);
    geo.computeVertexNormals();
    cache.set(key, geo);
    return geo;
  }
  const paws = { value: new T.Vector2() },
    wind = { value: 0 };
  function bend(s) {
    s.uniforms.paws = paws;
    s.uniforms.windPhase = wind;
    s.vertexShader =
      "uniform vec2 paws; uniform float windPhase;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed=position;
      mat4 base=modelMatrix;
      #ifdef USE_INSTANCING
        base=base*instanceMatrix;
      #endif
      vec2 root=base[3].xz;
      vec2 delta=root-paws;
      float d=length(delta), h=max(0.,position.y);
      float wave=sin(dot(root,vec2(2.2,1.4))-windPhase*2.1)+.33*sin(windPhase*3.7+root.y*5.);
      vec2 flex=h*wave*vec2(.13,.055)+delta/max(.035,d)*.61*(1.-smoothstep(.06,.68,d));
      vec2 axis=normalize(base[0].xz);
      transformed.xz+=h*vec2(dot(axis,flex),dot(vec2(-axis.y,axis.x),flex));
      transformed.y-=h*dot(flex,flex)*.49;`,
      );
  }
  const mat = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 1,
  });
  mat.onBeforeCompile = (s) => {
    bend(s);
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
  float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
  outgoingLight+=diffuseColor.rgb*(.16+.25*edge)*vec3(1.,.89,.69);
  #include <opaque_fragment>`,
    );
  };
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  depth.onBeforeCompile = bend;
  const crop = (parent, d, x, z) => {
    const fraction = d.age / (d.need || 2),
      mature = fraction >= 1;
    const o = new T.Mesh(template(d.k,false,mature?3:fraction>=.6?2:1),mat);
    o.scale.setScalar(
      (mature ? (d.k === 8 ? 1.44 : 1) : 0.36 + 0.7 * fraction) *
        (1 + 0.076 * sin(x * 11 + z * 6)),
    );
    o.rotation.y = x * 7 + z * 4;
    o.castShadow = o.receiveShadow = true;
    o.customDepthMaterial = depth;
    parent.add(o);
  };
  let state = 6991;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const locations = new Map();
  function place(k, x, z, scale) {
    if (!locations.has(k)) locations.set(k, []);
    const m = new T.Matrix4().makeRotationY(rand() * TAU);
    m.scale(vec(scale, scale, scale));
    m.setPosition(x, terrain.height(x, z) - 0.012, z);
    locations.get(k).push({ m, x, z, lod: 0 });
  }
  function clear(x, z) {
    if (
      stream.distance(x, z) < 0.52 ||
      !terrain.inside(x, z) ||
      z > terrain.coast(x) - 11
    )
      return false;
    if (abs(x) < 40 && abs(z) < 40) {
      if ((hypot(x, z) > 15 ? trail(x, z) : road(x, z)) < 0.075) return false;
      if (x > 2.62 && x < 9 && z > -0.04 && z < 3.67) return false;
    } else if (!terrain.clear(x, z, 1.55)) return false;
    return !walls.some(([a, b, w, h]) => abs(x - a) < w && abs(z - b) < h);
  }
  function patch(x, z, r, count, shade = false) {
    const used = [];
    for (let i = 0; i < count * 2 && used.length < count; i++) {
      const a = rand() * TAU,
        d = r * Math.sqrt(rand()),
        u = x + d * cos(a),
        v = z + d * sin(a) * 0.81;
      if (!clear(u, v) || used.some(([a, b]) => hypot(a - u, b - v) < 0.21))
        continue;
      used.push([u, v]);
      place(
        -1 - Math.floor(rand() * (shade ? 5 : 8)),
        u,
        v,
        (shade ? 0.67 : 0.85) + rand() * 0.35,
      );
    }
    for (let i = 0; i < count * 4; i++) {
      const a = rand() * TAU,
        d = r * Math.sqrt(rand()) * 1.27,
        u = x + d * cos(a),
        v = z + 0.81 * d * sin(a);
      if (clear(u, v))
        place(-20 - Math.floor(rand() * 3), u, v, 0.54 + rand() * 0.51);
    }
  }
  for (const [x, z, r, count] of [
    [26.25, -1.17, 0.91, 19],
    [24.63, -2.05, 0.96, 12],
    [23.3, -0.84, 0.65, 8],
    [26.65, -3.3, 0.9, 15],
    [25.2, 2.98, 1.64, 16],
    [31.8, -1.8, 1.03, 16],
    [23.3, -4.65, 1.23, 12],
    [2.1, 7.6, 0.94, 16],
    [3.6, 5.2, 1.06, 12],
    [-2.3, 4.4, 0.86, 11],
    [-2, -5, 0.85, 9],
    [-9, -1, 0.73, 8],
    [10, -3, 1, 13],
    [10, 3, 1, 14],
    [-10, 4, 1, 12],
    [1.87, 1.55, 0.65, 7],
    [6.9, -1.15, 0.83, 8],
  ])
    patch(x, z, r, count);
  for (const x of [-2.9, 4.7])
    for (let i = 0; i < 23; i++) {
      const u = x + Math.floor(i / 6) * 0.69,
        z = -26 + (i % 6) * 0.63;
      if (clear(u, z)) place(8, u, z, 1.8 + rand() * 0.63);
    }
  // Use the registered tree trunks as ecological anchors, with gaps between groves.
  for (const [x, z, w, h] of walls) {
    if (w !== h || w > 0.96 || rand() > 0.63 || hypot(x, z) < 12) continue;
    const a = rand() * TAU;
    patch(
      x + 1.84 * cos(a),
      z + 1.84 * sin(a),
      0.74 + rand() * 0.82,
      4 + Math.floor(rand() * 6),
      x < -35 && z < -10,
    );
  }
  // Bake contact washes into the terrain once, in the same coordinates as the trail map.
  const soil = map.image.getContext("2d");
  soil.save();
  soil.translate(1536, 1536);
  soil.scale(12, 12);
  function moss(x, z, r) {
    const wash = soil.createRadialGradient(x, z, 0, x, z, r);
    wash.addColorStop(0, "#193f34b0");
    wash.addColorStop(0.48, "#38612972");
    wash.addColorStop(1, "#8b973800");
    soil.fillStyle = wash;
    soil.fillRect(x - r, z - r, r * 2, r * 2);
  }
  // Break up the edges of the outer paths with drifts of sedges and low flowers.
  for (let i = 0; i < 3300; i++) {
    const x = rand() * 186 - 93,
      z = rand() * 156 - 88;
    if (max(abs(x), abs(z)) < 39 || !clear(x, z)) continue;
    const verge = !terrain.clear(x, z, 3.45);
    if (!verge && sin(0.19 * x + 0.11 * z) + cos(0.26 * z) < 0.58) continue;
    moss(x, z, 1.45);
    for (let j = 0; j < 14; j++) {
      const a = rand() * TAU,
        d = rand() * 1.28,
        u = x + cos(a) * d,
        v = z + sin(a) * d * 0.74;
      if (!clear(u, v)) continue;
      const k =
        j < 2 && verge
          ? -2 - Math.floor(rand() * 6)
          : -20 - Math.floor(rand() * 3);
      place(k, u, v, 0.7 + rand() * 0.64);
      soil.fillStyle = j % 3 ? "#d7b54e50" : "#16473977";
      soil.beginPath();
      soil.ellipse(u, v, 0.09 + rand() * 0.24, 0.059, 0.45 * sin(a), 0, TAU);
      soil.fill();
    }
  }
  // Short scattered grass between the larger woodland islands.
  for (let j = 0; j < 3600; j++) {
    const x = -94 + rand() * 59,
      z = -90 + rand() * 79;
    if (!clear(x, z) || sin(0.58 * x + z * 0.14) + cos(0.63 * z) < -0.58)
      continue;
    for (let i = 0; i < 4; i++) {
      const u = x + rand() * 0.75 - 0.375,
        v = z + rand() * 0.65 - 0.325;
      if (terrain.clear(u, v, 1.31))
        place(-21 - (i % 2), u, v, 0.42 + rand() * 0.47);
    }
  }
  for (const list of locations.values())
    for (const { x, z } of list) moss(x, z, 0.32);
  soil.restore();
  map.needsUpdate = true;

  const pools = [];
  for (const [k, list] of locations) {
    const tiers = [false, true].map((low) => {
      const mesh = new T.InstancedMesh(template(k, low), mat, list.length);
      mesh.count = 0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.receiveShadow = true;
      mesh.castShadow = !low;
      mesh.customDepthMaterial = depth;
      mesh.frustumCulled = false;
      S.add(mesh);
      return mesh;
    });
    pools.push({ list, tiers });
  }
  let lastX = Infinity,
    lastZ = Infinity,
    lastMode;
  function tick(p) {
    wind.value = clockU.value;
    mat.color.set([0xffffff, 0xf7ffdc, 0xffdbb8, 0xd9ebff][season()]);
    paws.value.set(p.x, p.z);
    const mode = season() * 2 + Number(liteGraphics);
    if (mode === lastMode && hypot(p.x - lastX, p.z - lastZ) < 0.65) return;
    lastX = p.x;
    lastZ = p.z;
    lastMode = mode;
    const close = liteGraphics ? 4.7 : 9,
      far = liteGraphics ? 20 : 35;
    for (const { list, tiers } of pools) {
      for (const obj of tiers) obj.count = 0;
      for (const item of list) {
        const d = (item.x - p.x) ** 2 + (item.z - p.z) ** 2;
        if (d > far * far) continue;
        if (season() === 3 && hypot(item.x - 26, item.z + 1) > 5) continue;
        item.lod = d < (close + (item.lod === 0 ? 0.85 : 0)) ** 2 ? 0 : 1;
        const mesh = tiers[item.lod];
        mesh.setMatrixAt(mesh.count++, item.m);
      }
      for (const mesh of tiers) {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
  return { tick, crop };
}
