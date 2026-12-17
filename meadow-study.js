// Village detailing and optional comparison controls.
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
  // Separate seed so brush density never changes object placement.
  for(let j=1;j<=9200;j++){
    const x=97*sin(j*17.65), z=87*sin(j*2.719);
    if(max(abs(x),abs(z))<17 || stream.distance(x,z)<.7)continue;
    const a=.44*sin(x*.63+z*.28), light=cos(x*.74-z*.34)+sin(z);
    ctx.fillStyle=light>.5?'#ffe98024':'#235c5320';
    ctx.beginPath();
    ctx.ellipse(x,z,.63+.37*cos(j),.16+.09*sin(j),a,0,2*PI);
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
  blades.setAttribute("bladeHeight",new T.Float32BufferAttribute(tips.filter((_,i)=>i%3===1),1));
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
  // Reuse the village's static instances. Keep both transforms for immediate A/B.
  const revised = [];
  const finishing = new T.Group();
  extra.add(finishing);
  const detail = new T.Group();
  const parts = new T.Object3D(),
    matrix = new T.Matrix4();
  const treePatch = new T.Group();
  const sprigGeo = new T.IcosahedronGeometry(1, 0);
  const greens = [0x486539, 0x769136, 0xa1ae42, 0xc2bb51];
  function sprig(parent, x, y, z, r, angle, tone) {
    const leaf = shape(
      parent,
      sprigGeo,
      greens[tone],
      x,
      y,
      z,
      r,
      r * 0.26,
      r * 0.56,
    );
    leaf.rotation.set(0.23 + random() * 0.85, angle, 0.72 * random() - 0.36);
  }
  for (const mesh of S.children) {
    if (
      !mesh.isInstancedMesh ||
      ![foliage, twig, ball, box].includes(mesh.geometry)
    )
      continue;
    const original = mesh.instanceMatrix.array;
    let adjusted;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.decompose(parts.position, parts.quaternion, parts.scale);
      const { x, y, z } = parts.position,
        s = parts.scale;
      if (hypot(x, z) > 38) continue;
      if (mesh.geometry === foliage && mesh.material === leafMat && y > 3) {
        // Split formerly spherical crowns into irregular, sloping shelves.
        const broad = s.x > 1.09;
        s.y *= broad ? 0.73 : 0.56 + random() * 0.34;
        s.x *= 1.03 + random() * 0.19;
        parts.position.y +=
          0.27 * sin(0.8 * x + 1.4 * z) + 0.18 * cos(2.2 * x - z);
        parts.rotateZ(0.23 * sin(x + z));
        if (broad && hypot(x, z) < 30) {
          for (let j = 0; j < 6; j++) {
            const a = j * 2.4 + y,
              d = s.x * (0.85 + random() * 0.25);
            const u = x + cos(a) * d,
              v = z + sin(a) * d,
              h = parts.position.y + (random() - 0.6) * s.y;
            const l = put(treePatch, new T.Mesh(foliage, leafMat), u, h, v);
            l.scale.set(0.58 * s.x, 0.29 * s.y, 0.41 * s.z);
            l.rotation.set(0.1, -a, 0.32 * random() - 0.16);
            for (let k = 0; k < 7; k++) {
              const b = a + random() * 2 - 1;
              sprig(
                treePatch,
                u + 0.48 * s.x * cos(b),
                h + 0.32 * (random() - 0.42),
                v + 0.48 * s.z * sin(b),
                0.13 + random() * 0.19,
                -b,
                k % 3,
              );
            }
          }
        }
      } else if (
        mesh.geometry === ball &&
        abs(z + 5.84) < 0.01 &&
        abs(s.x - 0.223) < 0.001
      ) {
        // Replace beads of ivy with overlapping folded leaves.
        s.multiplyScalar(0.44);
        for (let j = 0; j < 8; j++)
          sprig(
            detail,
            x + random() * 0.42 - 0.21,
            y + random() * 0.38 - 0.19,
            z + 0.09 + random() * 0.06,
            0.085 + random() * 0.118,
            random() * 0.65,
            j % 3,
          );
      } else if (
        mesh.geometry === box &&
        abs(s.x - 0.404) < 0.001 &&
        abs(s.y - 0.127) < 0.001 &&
        y > 3
      ) {
        parts.position.y += 0.047 + random() * 0.027;
        parts.rotateZ(Math.sign(parts.rotation.z) * (-0.085 + random() * 0.03));
        s.z *= 0.966;
      } else continue;
      adjusted ??= original.slice();
      parts.updateMatrix();
      parts.matrix.toArray(adjusted, i * 16);
    }
    if (adjusted) revised.push({ mesh, original: original.slice(), adjusted });
  }
  const leavesByMaterial = new Map();
  treePatch.updateMatrixWorld();
  treePatch.traverse((o) => {
    if (!o.isMesh) return;
    if (!leavesByMaterial.has(o.material)) leavesByMaterial.set(o.material, []);
    leavesByMaterial.get(o.material).push(o);
  });
  for (const [material, list] of leavesByMaterial) {
    const mesh = new T.InstancedMesh(
      list[0].geometry,
      material === leafMat ? leafMat : treeMaterial(material),
      list.length,
    );
    list.forEach((o, i) => mesh.setMatrixAt(i, o.matrixWorld));
    mesh.receiveShadow = true;
    // Let the existing canopy cast dappled shadows, keeping the fine tips cheap.
    finishing.add(mesh);
  }
  // Gable trusses, a tiled ridge, masonry chimney and warm porch lantern.
  for (const [x, z] of [
    [5, -8],
    [-12, -7],
  ]) {
    const house = group(detail, x, 0, z);
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 3; i++) {
        let h = 1.97 - i * 0.46;
        B(house, wood, side * i * 0.68, 3 + h / 2, 2.006, 0.084, h, 0.095);
      }
      for (let j = 0; j < 11; j++) {
        const u = 0.14 + j * 0.287;
        B(
          house,
          j % 3 === 0 ? 0xb24920 : 0xc4542c,
          side * u,
          5.208 - u * 0.675,
          2.412,
          0.411,
          0.115,
          0.149,
        ).rotation.z = -side * 0.48;
      }
    }
    for (let j = -5; j <= 5; j++)
      L(
        house,
        j % 2 ? 0xb24920 : 0xc4542c,
        0,
        5.192,
        j * 0.45,
        0.147,
        0.447,
      ).rotation.x = PI / 2;
    for (let j = 0; j < 6; j++)
      B(
        house,
        j % 2 ? 0xb17139 : 0x994522,
        1.59,
        4.48 + j * 0.163,
        -0.5,
        0.69,
        0.148,
        0.73,
      );
    B(house, 0xb19779, 1.59, 5.36, -0.5, 0.84, 0.11, 0.84);
  }
  const porch = group(detail, 5.25, 2.24, -5.61);
  B(porch, dark, 0, 0.25, -0.17, 0.08, 0.073, 0.48);
  L(porch, dark, 0, 0.16, 0, 0.024, 0.19);
  B(porch, 0xffb53b, 0, -0.06, 0, 0.18, 0.265, 0.18);
  for (const s of [-1, 1]) {
    B(porch, dark, 0, -0.06 + s * 0.156, 0, 0.259, 0.055, 0.259);
    B(porch, wood, 0.103 * s, -0.06, 0.094, 0.022, 0.27, 0.022);
  }
  // Limewash with larger, softer tonal variations than the original timber grain.
  const plaster = mats[0xffdfa4],
    oldMap = plaster.map;
  const wash = document.createElement("canvas");
  wash.width = wash.height = 512;
  const brush = wash.getContext("2d");
  brush.fillStyle = "#fff5e2";
  brush.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3700; i++) {
    const x = random() * 512,
      y = random() * 512;
    brush.fillStyle = i % 2 ? "#c6844a13" : "#fffbed74";
    brush.beginPath();
    brush.ellipse(
      x,
      y,
      random() * 21 + 1,
      random() * 6 + 0.3,
      random() * 0.4 - 0.2,
      0,
      2 * PI,
    );
    brush.fill();
  }
  const washMap = new T.CanvasTexture(wash);
  washMap.colorSpace = T.SRGBColorSpace;

  function batch(patch, parent) {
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
      parent.add(mesh);
    }
  }
  if(artStudy)batch(patch, extra);
  batch(detail, finishing);
  const gouache = new T.Group(),
    forks = new T.Group();
  S.add(gouache);
  const paintOn = { value: 1 },
    sunRay = { value: new T.Vector3() };
  // Bifurcating tapered limbs run from the actual stem transforms to lower leaf shelves.
  const axis = new T.Vector3(0, 1, 0);
  function limb(start, end, r, bark) {
    const delta = end.clone().sub(start),
      mid = start.clone().lerp(end, 0.5);
    const branch = new T.Mesh(treeStem, bark);
    branch.position.copy(mid);
    branch.scale.set(r, delta.length() + 0.05, r);
    branch.quaternion.setFromUnitVectors(axis, delta.normalize());
    forks.add(branch);
  }
  for (const trunk of S.children) {
    if (!trunk.isInstancedMesh || trunk.geometry !== treeStem) continue;
    for (let i = 0; i < trunk.count; i++) {
      trunk.getMatrixAt(i, matrix);
      matrix.decompose(parts.position, parts.quaternion, parts.scale);
      const { x, z } = parts.position;
      if (max(abs(x),abs(z))>44 || parts.scale.x<.2) continue;
      const r = parts.scale.x,
        h = parts.scale.y;
      for (let j = 0; j < 3; j++) {
        const a = 2.4 * j + x * 0.86 + z,
          reach = r * (3.6 + random() * 1.6);
        const p = new T.Vector3(0, -0.08 + j * 0.062, 0).applyMatrix4(matrix);
        const point = (a, d, k) =>
          new T.Vector3(x + cos(a) * reach * d, terrain.height(x,z) + h * k, z + sin(a) * reach * d);
        const elbow = point(a, 0.57, 0.59 + j * 0.04),
          knuckle = point(a + 0.19, 1, 0.71 + j * 0.04);
        limb(p, elbow, r * 0.51, trunk.material);
        limb(elbow, knuckle, r * 0.29, trunk.material);
        limb(knuckle, point(a + 0.28, 1.16, 0.96), r * 0.156, trunk.material);
        limb(elbow, point(a - 0.42, 0.93, 0.93), r * 0.19, trunk.material);
      }
    }
  }
  batch(forks, gouache);
  // A small, mipmapped paint layer in metres. No animated screen-space noise.
  const strokes = document.createElement("canvas");
  strokes.width = strokes.height = 1536;
  const ink = strokes.getContext("2d");
  ink.setTransform(48, 0, 0, 48, 768, 768);
  function dash(x, z, w, h, a, color) {
    ink.save();
    ink.translate(x, z);
    ink.rotate(a);
    ink.fillStyle = color;
    ink.beginPath();
    ink.moveTo(-w, 0);
    ink.lineTo(-w * 0.45, -h);
    ink.lineTo(w * 0.92, -0.27 * h);
    ink.lineTo(w * 0.46, h * 0.61);
    ink.lineTo(-w * 0.28, h);
    ink.fill();
    ink.restore();
  }
  const reeds = [],
    tints = [];
  for (let i = 0; i < 22500; i++) {
    const x = random() * 30 - 15,
      z = random() * 26 - 12,
      d = road(x, z);
    const fringe = abs(d) < 0.38;
    if (
      stream.distance(x, z) < 0.15 ||
      (x > 2.5 && x < 9 && z > -0.3 && z < 3.8)
    )
      continue;
    const angle = 0.5 * sin(x * 1.3 + z) + 0.4 * random();
    const tone = sin(x * 2 + z * 0.8) + cos(z * 2.3) + random() * 0.9;
    if (d < -0.35 && random() < 0.68) continue;
    const w = (fringe ? 0.21 : 0.14) * (0.22 + random());
    const color =
      d < -0.12 + sin(z * 9 - x) * 0.09
        ? tone > 0.44
          ? "#ffe3a779"
          : "#9d4f2e69"
        : tone < 0
          ? "#1d594980"
          : tone > 1.4
            ? "#f4cb4999"
            : "#65913e75";
    dash(x, z, w, w * (0.16 + random() * 0.32), angle, color);
    if (fringe) dash(x + 0.04, z - 0.08, w * 0.54, 0.027, angle, color);
    if (d < -0.11 || d > 2.5 || random() > 0.18 || tone < 0.1) continue;
    const h = (0.08 + 0.18 * random()) * (fringe ? 0.79 : 1.18);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.047,
        v = z + random() * 0.06,
        l = h * (0.55 + random() * 0.68),
        b = 0.04 + j * 0.098;
      reeds.push(u - 0.028, 0, v, u + 0.029, 0, v + 0.006, u + b, l, v + 0.058);
      tints.push(
        0.08,
        0.15,
        0.035,
        0.11,
        0.18,
        0.04,
        0.44 + random() * 0.33,
        0.63,
        0.12,
      );
    }
  }
  const reedGeo = new T.BufferGeometry();
  reedGeo.setAttribute("bladeHeight", new T.Float32BufferAttribute(reeds.filter((_,i)=>i%3===1),1));
  for(let i=0;i<reeds.length;i+=9){
    const y=terrain.height(reeds[i]+.028,reeds[i+2]);
    for(const j of [1,4,7]) reeds[i+j]+=y;
  }
  reedGeo.setAttribute("position", new T.Float32BufferAttribute(reeds, 3));
  reedGeo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const tuft = new T.Mesh(reedGeo, grass);
  tuft.receiveShadow = true;
  gouache.add(tuft);
  const stain = new T.CanvasTexture(strokes);
  stain.colorSpace = T.SRGBColorSpace;
  stain.anisotropy = 4;
  const wetSoil = field.onBeforeCompile;
  field.onBeforeCompile = (s) => {
    wetSoil(s);
    s.uniforms.strokeMap = { value: stain };
    s.uniforms.paintOn = paintOn;
    s.fragmentShader =
      "uniform sampler2D strokeMap; uniform float paintOn;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec4 pigment=texture2D(strokeMap,soil.xz*vec2(1.,-1.)/32.+.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,pigment.rgb,paintOn*pigment.a*(1.-smoothstep(12.,15.,max(abs(soil.x),abs(soil.z)))));
    `,
      );
  };
  leafMat.onBeforeCompile = (s) => {
    clearSight(s);
    s.uniforms.breeze=clockU;
    s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 root=instanceMatrix[3].xz;
        transformed.x+=.026*(position.y+.55)*sin(breeze*1.39+dot(root,vec2(.58,.31)));
      #endif
    `);
    s.uniforms.sunRay = sunRay;
    s.uniforms.paintOn = paintOn;
    s.fragmentShader =
      "uniform vec3 sunRay;uniform float paintOn;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      if(paintOn>.5){
        vec3 lightDir=mat3(viewMatrix)*sunRay;
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
        float glow=max(0.,dot(lightDir,normalize(sightPoint)));
        float band=smoothstep(.08,.39,dot(normal,lightDir)+.27*diffuseColor.g);
        vec3 hue=mix(vec3(.61,.88,.97),vec3(1.22,1.09,.76),band);
        outgoingLight=outgoingLight*hue+vec3(1.,.73,.16)*(.08+.47*glow)*rim*(.2+diffuseColor.g);
      }
      #include <opaque_fragment>
    `,
      );
  };
  // A short edge-aware wash in linear light followed by cool shadow and ochre highlight ramps.
  studyGrade = (s) => {
    s.uniforms.paintOn = paintOn;
    s.fragmentShader =
      "uniform float paintOn;\n" +
      s.fragmentShader.replace(
        "gl_FragColor=vec4(c,1.);",
        `
      if(paintOn>.5){
        vec3 key=texture2D(sceneMap,st).rgb;
        vec3 wash=vec3(0.);float weights=0.;
        for(int i=0;i<4;i++){
          vec2 dir=i==0?vec2(1.,.32):i==1?vec2(-1.,-.32):i==2?vec2(.28,-1.):vec2(-.28,1.);
          vec3 tap=texture2D(sceneMap,st+dir*pixel*1.32).rgb;
          vec3 delta=tap-key;
          float w=1.-smoothstep(.004,.064,dot(delta,delta));
          wash+=delta*w;weights+=w;
        }
        c=max(vec3(0.),c+.56*wash/(1.+weights));
        float y=dot(c,vec3(.2126,.7152,.0722));
        float shade=1.-smoothstep(.045,.30,y);
        c=mix(vec3(y),c,1.12);
        c*=mix(vec3(1.08,1.025,.945),vec3(.77,.94,1.09),shade);
        c+=shade*vec3(.006,.014,.021);
        c=mix(c,vec3(.28,.53,.57),.12*smoothstep(18.,62.,-p.z)*(1.-smoothstep(78.,100.,-p.z)));
        c=max(c,vec3(.002));
      }
      gl_FragColor=vec4(c,1.);
    `,
      );
  };

  // Tint plaster and clay separately from the structural beams.
  const colors = [
    [0xffdfa4, 0xffedca],
    [0xa64426, 0xbe4221],
    [wood, 0x82412b],
    [green, 0x527638],
    [dark, 0x492c26],
  ];
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;bottom:11%;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:5px;background:#332616c9;border-radius:24px;white-space:nowrap;z-index:3";
  if(artStudy)document.body.append(panel);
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
    mid = button("V6.0", () => switchLook(true, false)),
    fresh = button("V6.1", () => switchLook(true)),
    art = button("V6.2", () => switchLook(true, true, true));
  function switchLook(v, latest = v, paint = false) {
    paintOn.value = paint ? 1 : 0;
    gouache.visible = paint;
    art.classList.toggle("on", paint);
    finishing.visible = latest;
    for (const { mesh, original, adjusted } of revised) {
      mesh.instanceMatrix.array.set(latest ? adjusted : original);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
    }
    plaster.map = latest ? washMap : oldMap;
    enabled = v;
    extra.visible = v;
    field.map = v ? painted : map;
    meadow.material = v ? grass : grassMat;
    for (const [key, col] of colors) mats[key]?.color.set(v ? col : key);
    old.classList.toggle("on", !v);
    if (v && !latest) plaster.color.set(0xffd391);
    mid.classList.toggle("on", v && !latest);
    fresh.classList.toggle("on", latest && !paint);
  }
  const times = [7.5, 12, 16.8],
    cn = ["清晨", "正午", "傍晚"],
    en = ["Morning", "Noon", "Dusk"];
  const time = button("", () => (hour = times[(times.indexOf(hour) + 1) % 3]));
  const views = [
    [0, 8, 0.077, 0.11, 5.6],
    [3, -1, 0.033, -0.22, 5.35],
    [-15, 5, -0.08, 0.92, 6],
  ];
  let view = 0;
  function place() {
    if (inside || mode || trip || atlas.dialog.open) return;
    let [x, z, tilt, angle, distance] = views[view];
    bunny.position.set(x, 0, z);
    bunny.rotation.y = angle;
    pitch = tilt;
    yaw = angle;
    zoom = distance;
    boom = Infinity;
  }
  const reset = button("", () => {
    view = 0;
    place();
  });
  const angleButton = button("", () => {
    view = (view + 1) % views.length;
    place();
  });
  panel.style.maxWidth = "96vw";
  panel.style.flexWrap = "wrap";
  panel.style.width = "max-content";
  panel.style.justifyContent = "center";
  studyFrame = () => {
    panel.hidden = inside || !!mode || !!trip;
    panel.style.display = panel.hidden ? "none" : "flex";
    time.textContent = (D.en ? en : cn)[times.indexOf(hour)];
    angleButton.textContent = tr("换机位", "View");
    reset.textContent = tr("复位", "Reset");
    if (!enabled) return;
    sunRay.value.subVectors(sun.position, sun.target.position).normalize();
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
  // Preserve the game clock, seasons, lamp cycle, wet ground and user settings.
  if (!artStudy) {
    switchLook(true,true,true)
    const ambient=new T.Color()
    studyFrame=()=>{
      sunRay.value.subVectors(sun.position,sun.target.position).normalize()
      const daylight=T.MathUtils.smoothstep(sun.intensity,.55,1.95)
      S.fog.density*=1-.43*daylight
      S.fog.color.lerp(ambient.set(0xbbd8d2),daylight*.63)
      hemi.color.lerp(ambient.set(0xb8dafa),daylight*.76)
      fill.color.lerp(ambient.set(0x9ac0ed),daylight*.82)
      fill.intensity*=1-.29*daylight
      sun.intensity*=1+.29*daylight
      grass.color.copy(grassMat.color).multiply(ambient.set(0xf3efaa))
      grass.visible=grassMat.visible
      leafMat.emissiveIntensity*=.59
      field.color.multiply(ambient.set(0xfff4d4))
      gouache.visible=true
    }
    return
  }
  const originalWeather = weather;
  weather = (dt, t, p) => {
    D.clock = (hour - 6) * 120;
    originalWeather(0, t, p);
    if (inside) panel.style.display = "none";
  };
  D.volume = 0;
  D.clock = (hour - 6) * 120;
  switchLook(enabled, enabled, enabled);
  begin.click();
  reset.click();
})();
