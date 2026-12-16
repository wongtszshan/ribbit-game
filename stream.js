// The same sampled banks drive terrain, the water mesh, fishing and movement.
function makeStream() {
  const rows = 1024,
    step = 256 / rows;
  const west = [],
    east = [];
  const crossing = (z) => (z > 14.7 ? 28.4 : z < -13.7 ? -28.4 : 1);
  const gap = (z) => abs(z - crossing(z));
  for (let i = 0; i <= rows; i++) {
    const z = i * step - 128;
    const k = T.MathUtils.smoothstep(gap(z), 1.46, 5.7);
    const bay = Math.exp(-(((z - 20) / 3.9) ** 2));
    const bend =
      z < 1
        ? 1.46 * sin(z * 0.31) * T.MathUtils.smoothstep(-z, 6, 14) - 0.3
        : -1.45 * sin(z * 0.246) + 0.38 * cos(z * 0.67);
    const mid =
      -6 +
      k *
        (bend + 0.14 * sin(z * 1.43)) *
        (1 - T.MathUtils.smoothstep(-z, 68, 77));
    const half =
      2.04 +
      1.7 * T.MathUtils.smoothstep(-z, 68, 77) +
      k * (0.31 * sin(z * 0.61) + 0.19 * cos(z * 1.12) + 1.73 * bay);
    west.push(mid - half + 0.115 * k * sin(z * 2.71));
    east.push(mid + half + 0.13 * k * cos(z * 2.43));
  }
  function edge(z, s) {
    const i = min(rows - 0.00001, max(0, (z + 128) / step)),
      j = Math.floor(i),
      a = s < 0 ? west : east;
    return a[j] + (a[j + 1] - a[j]) * (i - j);
  }
  function distance(x, z) {
    return max(edge(z, -1) - x, x - edge(z, 1));
  }
  const center = (z) => (edge(z, -1) + edge(z, 1)) * 0.5;
  function cast(p) {
    const d = distance(p.x, p.z),
      onBridge = gap(p.z) < 1.46;
    if (
      p.z < -76 ||
      p.z > terrain.coast(p.x) - 3 ||
      d > 1.46 ||
      (!onBridge && d < 0)
    )
      return null;
    const z = p.z + (p.z >= crossing(p.z) ? 1 : -1) * (onBridge ? 3 : 0.42);
    const mid = center(z);
    const x = onBridge
      ? mid + 0.4 * (p.x + 6)
      : mid + Math.sign(p.x - mid) * max(0, edge(z, 1) - mid - 2.2);
    return new T.Vector3(x, -0.14, z);
  }
  function ground(field) {
    for (const s of [-1, 1])
      for (let strip = 0; strip < rows; strip += 128) {
        const cols = 192,
          g = new T.PlaneGeometry(1, 1, cols, 128);
        const a = g.attributes.position;
        for (let j = 0; j <= 128; j++) {
          const z = (j + strip) * step - 128,
            bank = edge(z, s);
          for (let n = 0; n <= cols; n++) {
            const i = j * (cols + 1) + n,
              u = s === 1 ? n : cols - n;
            const d =
              u < 4
                ? [-0.18, 0, 0.105, 0.32][u]
                : 0.32 + ((128 - s * bank - 0.32) * (u - 3)) / (cols - 3);
            const x = bank + s * d;
            const y = u < 3 ? [-0.34, -0.145, -0.047][u] : terrain.height(x, z);
            a.setXYZ(i, x, y, z);
            g.attributes.uv.setXY(i, 0.5 + x / 256, 0.5 - z / 256);
          }
        }
        g.computeVertexNormals();
        const o = put(S, new T.Mesh(g, field), 0, 0, 0);
        o.receiveShadow = true;
      }
  }
  function surface(time) {
    const g = new T.PlaneGeometry(1, 1, 1, rows);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < 2; i++) {
        const z = j * step - 128;
        g.attributes.position.setXYZ(
          j * 2 + i,
          i ? east[j] + 0.05 : west[j] - 0.05,
          -0.145,
          z,
        );
        g.attributes.uv.setXY(j * 2 + i, i, east[j] - west[j]);
      }
    const mat = new T.ShaderMaterial({
      uniforms: {
        time,
        skyPaint: { value: panorama },
        tintWater: { value: new T.Color() },
      },
      vertexShader: `varying vec3 v; varying vec2 channel;
      void main(){v=position;channel=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v; varying vec2 channel;
      uniform float time; uniform vec3 tintWater; uniform sampler2D skyPaint;
      void main(){
        if(v.z < -80. || v.z > 86.+3.8*sin(v.x*.11)+2.*sin(v.x*.19+.8))discard;
        float d=min(channel.x,1.-channel.x)*channel.y;
        float along=v.z-time*.44;
        float across=(channel.x-.5)*channel.y;
        float bend=sin(along*1.7+across*3.)+.45*sin(4.3*along-across*2.);
        float wave=sin(11.*across+bend+sin(2.*along))+.6*sin(along*4.+2.*across+time*.7);
        float rim=1.-smoothstep(.0,1.14,d+.08*bend);
        vec3 col=mix(vec3(.045,.335,.392),vec3(.195,.586,.473),rim);
        vec3 view=normalize(cameraPosition-v);
        vec3 ref=reflect(-view,vec3(0.,1.,0.));
        vec2 sky=vec2(.64-.477*atan(ref.x,ref.z),clamp(.135+ref.y*.83,.13,.97));
        vec3 paint=texture2D(skyPaint,sky+vec2(.014*bend,.023*wave)).rgb;
        col=mix(col,paint,.09+.25*pow(1.-view.y,3.));
        col+=.013*bend+.009*wave;
        float gleam=sin(across*3.1+along*2.3)+sin(v.z*1.83-time*.53)+.35*cos(across*6.2);
        float glint=smoothstep(1.37,1.61,wave)*smoothstep(.0,.45,d)*smoothstep(-.44,1.14,gleam);
        float lace=(1.-smoothstep(.012,.047,abs(d-.065-.03*bend)))*smoothstep(-.55,.54,bend);
        col+=vec3(.74,.92,.84)*(.56*glint+.37*lace);
        // A broken line of foam follows the sampled bank. Deeper runs stay quiet.
        float shoal=1.-smoothstep(.12,.87,d);
        float caustic=sin(13.*across+2.*bend)+sin(8.*along+wave);
        float ripple=abs(d-.23-.044*bend-.034*sin(7.*along));
        col=mix(col,vec3(.46,.68,.43),.34*shoal);
        col+=vec3(.57,.79,.64)*shoal*(.16*smoothstep(1.42,1.94,caustic)
             +.38*(1.-smoothstep(.006,.036,ripple))*smoothstep(.13,.88,gleam));
        col*=.81+.19*smoothstep(.0,.16,d);
        float bridge=min(abs(v.z-1.),abs(abs(v.z)-28.4));
        col*=.62+.38*smoothstep(1.05,1.76,bridge+.04*wave);
        gl_FragColor=vec4(col*tintWater,1.);
        #include <colorspace_fragment>
      }`,
    });
    S.add(new T.Mesh(g, mat));
    return mat;
  }
  function dress() {
    const stone = new T.DodecahedronGeometry(1, 0);
    for (const s of [-1, 1])
      for (let i = 0; i < 54; i++) {
        const z0 = -72 + i * 2.73 + s * 0.84 + 0.47 * sin(i * 7);
        if (gap(z0) < 2.38 || sin(i * 1.8 + s) < -0.56) continue;
        for (let j = 0; j < 4; j++) {
          const z = z0 + 0.34 * j,
            r = 0.14 + 0.29 * (0.5 + 0.5 * cos(i + j * 2.4));
          const x = edge(z, s) + s * (0.16 * sin(i * 8 + j) - 0.03);
          const o = shape(
            world,
            stone,
            [0x938775, 0xb2a58a, 0x7e806e][(i + j) % 3],
            x,
            -0.1,
            z,
            r,
            0.67 * r,
            r * 0.86,
          );
          o.rotation.set(0.21 * sin(j), i + j, 0.18 * cos(i));
          if (j === 0 && i % 2 === 0) {
            for (let n = -3; n <= 3; n++) {
              const y = 0.24 + 0.12 * sin(i + n);
              E(
                world,
                n % 2 ? 0x829a42 : 0x627d38,
                x - s * 0.22,
                0.055,
                z + n * 0.075,
                0.036,
                y,
                0.049,
              ).rotation.x = n * 0.24;
            }
            L(world, green, x - s * 0.21, 0.2, z, 0.018, 0.68);
            L(world, 0x91532f, x - s * 0.21, 0.52, z, 0.047, 0.19);
          }
        }
      }
    for (const s of [-1, 1])
      for (const a of [6.1, 17.9, 20.3, 22.1, -16.2]) {
        if (a === 6.1 && s < 0) continue;
        for (let j = 0; j < (a > 14 ? 7 : 3); j++) {
          const z = a + 0.41 * sin(j * 2.4) + 0.145 * j;
          const x = edge(z, s) - s * (0.39 + 0.13 * j + 0.19 * cos(j * 2.4));
          const r = 0.2 + 0.048 * cos(j * 1.75);
          E(
            world,
            j % 2 ? 0x6c9447 : 0x497e54,
            x,
            -0.128,
            z,
            r,
            0.016,
            0.88 * r,
          );
          if (j === 3) {
            for (let n = 0; n < 8; n++) {
              const t = (n * PI) / 4;
              const petal = E(
                world,
                n % 2 ? 0xffe6d6 : 0xf39a9a,
                x + 0.074 * sin(t),
                -0.065,
                z + 0.074 * cos(t),
                0.043,
                0.048,
                0.106,
              );
              petal.rotation.order = "YXZ";
              petal.rotation.y = t;
              petal.rotation.x = -0.43;
            }
            E(world, 0xffbb38, x, -0.025, z, 0.052, 0.047, 0.052);
          }
        }
      }
  }
  return { edge, distance, center, cast, ground, surface, dress };
}
