// Mossbrook 5.0. Solar time is driven exclusively by the saved game clock.
function valleyLighting() {
  const hemi = S.children.find((o) => o.isHemisphereLight);
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  const tint = new T.Color(),
    focus = new T.Vector3();
  const wet = { value: 0 },
    beams = { value: 0 },
    tintWater = { value: new T.Color() };
  // Two seamless painted ridges in the sky cylinder. Only the cloud layer drifts.
  sky.material.onBeforeCompile=(s)=>{
    s.uniforms.airTime=clockU;
    s.fragmentShader='uniform float airTime;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uvSky=vMapUv;
      float a=uvSky.x*2.0943951;
      float h=uvSky.y;
      vec3 skyInk=texture2D(map,uvSky+vec2(.00042*airTime,0.)).rgb;
      float farHill=.434+.035*sin(6.*a)+.022*cos(13.*a)+.009*sin(31.*a)+.004*sin(73.*a);
      float nearHill=.387+.022*sin(9.*a+1.)+.014*cos(17.*a)+.004*sin(67.*a);
      skyInk=mix(skyInk,vec3(.44,.65,.69),.79*(1.-smoothstep(farHill-.002,farHill+.002,h)));
      skyInk=mix(skyInk,vec3(.24,.47,.48),.85*(1.-smoothstep(nearHill-.002,nearHill+.002,h)));
      diffuseColor.rgb*=skyInk;
    `);
  };
  brook.uniforms.tintWater = tintWater;
  // Paint damp soil in world space. Break up the reflected sky at grazing angles.
  field.onBeforeCompile = (s) => {
    s.uniforms.clouds = { value: panorama };
    s.uniforms.damp = wet;
    s.uniforms.airTint = tintWater;
    s.vertexShader =
      "varying vec3 soil;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        "soil=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>",
      );
    s.fragmentShader =
      "varying vec3 soil; uniform sampler2D clouds; uniform float damp; uniform vec3 airTint;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      if(damp>0.001){
        vec2 p=soil.xz;
        float w=sin(p.x*3.2+sin(p.y*4.))+sin(p.y*5.+p.x)+.18*sin(p.y*44.+sin(p.x*16.));
        float path=1.-smoothstep(.65,1.15,min(abs(p.x),min(abs(p.y-1.),abs(length(p)-29.))));
        float film=damp*path*smoothstep(.33,1.23,w);
        float grazing=1.-abs(normalize(cameraPosition-soil).y);
        outgoingLight*=1.-damp*.09-film*.25;
        vec3 ref=reflect(normalize(soil-cameraPosition),vec3(0.,1.,0.));
        vec2 skyUV=vec2(atan(ref.x,ref.z)*-.477+.64,clamp(.16+ref.y*1.3,.15,.95));
        vec3 reflection=texture2D(clouds,skyUV+.009*w).rgb;
        outgoingLight+=airTint*mix(vec3(.48,.68,.76),reflection,.69)*film*(.12+.56*grazing*grazing);
      }
      #include <opaque_fragment>`,
      );
  };
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d"),
    grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [k, a] of [
    [0, 1],
    [0.16, 0.65],
    [0.45, 0.2],
    [1, 0],
  ])
    grad.addColorStop(k, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const halo = new T.CanvasTexture(canvas);
  fireflies.material.map = halo;
  fireflies.material.depthWrite = false;
  const lampMat = new T.SpriteMaterial({
    map: halo,
    color: 0xffad48,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const poolMat = new T.MeshBasicMaterial({
    map: halo,
    color: 0xffad48,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new T.PlaneGeometry(4.8, 4.8);
  function lightAt(x, y, z, size, parent = S) {
    const glow = put(parent, new T.Sprite(lampMat), x, y, z);
    glow.scale.setScalar(size);
    put(parent, new T.Mesh(pool, poolMat), x, 0.018, z + 0.28).rotation.x =
      -PI / 2;
  }
  lanterns.children
    .filter((o) => o.material === mats[0xffbf48])
    .forEach((o) => {
      const { x, y, z } = o.position;
      lightAt(x, y, z + 0.19, 1.85, lanterns);
    });
  lightAt(6.19, 1.58, -5.82, 3.3);

  const porch = put(S, new T.PointLight(0xffb35e, 0, 5), 5.65, 1.72, -5.18);
  // Project small moving gaps through overlapping leaf clusters in the shadow pass only.
  // Remove the moving shadow camera translation from the light-space coordinates.
  // mvPosition already includes all instance and model transforms.
  const canopy = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  canopy.onBeforeCompile = (shader) => {
    shader.uniforms.windClock = clockU;
    shader.vertexShader =
      "varying vec2 projectedLeaf;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nprojectedLeaf=mvPosition.xy-viewMatrix[3].xy;",
      );
    shader.fragmentShader =
      "varying vec2 projectedLeaf;uniform float windClock;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `
      #include <clipping_planes_fragment>
      vec2 q=projectedLeaf;
      q.x+=.055*sin(windClock*1.3+q.y*2.);
      float gaps=sin(17.*q.x+2.*sin(9.*q.y))+sin(21.*q.y+q.x*7.)+.62*sin(37.*q.x-23.*q.y);
      float clearing=sin(q.x*3.4+sin(q.y*2.2))+cos(4.3*q.y-q.x);
      if(gaps+.54*clearing>1.43)discard;`,
      );
  };
  S.children.forEach((o) => {
    if (o.material === leafMat) o.customDepthMaterial = canopy;
  });
  const draw = forestPass(beams);
  const right = new T.Vector3(), up = new T.Vector3();
  const snap = (axis, span, resolution) => {
    const step = span / resolution;
    const offset = focus.dot(axis);
    focus.addScaledVector(axis, Math.round(offset / step) * step - offset);
  };
  function update(seconds, cold) {
    const h = 6 + D.clock / 120,
      rain = wetDay(),
      dawn = 1 - smooth(h, 6, 9.4),
      dusk = smooth(h, 15.4, 18.1) * (1 - smooth(h, 18.1, 19.6)),
      night = smooth(h, 17.7, 19.85),
      warmth = (dawn * 0.68 + dusk) * (rain ? 0.23 : 1);
    const lamps = smooth(h, 16.9, 18.8) + (rain ? 0.25 : 0) * (1 - night);
    sky.material.color
      .set(rain ? 0xb7c9df : 0xffffff)
      .lerp(tint.set(0xffb183), warmth)
      .lerp(tint.set(0x43568c), night);
    S.background.copy(sky.material.color);
    S.fog.color
      .set(rain ? 0xb7c9cc : 0xf5efcc)
      .lerp(tint.set(0xffc293), warmth)
      .lerp(tint.set(0x414f79), night);
    S.fog.density = 0.019 + dawn * 0.011 + (rain ? 0.011 : 0) + night * 0.006;
    sun.color
      .set(rain ? 0xe2edff : 0xffedcb)
      .lerp(tint.set(0xff9851), warmth)
      .lerp(tint.set(0x9bbaff), night);
    sun.intensity = (rain ? 0.84 : 2.16) * (1 - 0.79 * night);
    hemi.color.set(rain ? 0xcdddf2 : 0xfff8ee).lerp(tint.set(0xadc6ff), night);
    hemi.groundColor.set(0xdec6aa).lerp(tint.set(0x7b79ae), night);
    hemi.intensity = 1.24 - 0.32 * warmth - 0.61 * night;
    fill.color.set(0xfff5e5).lerp(tint.set(0x9cbdff), night);
    fill.intensity = 0.72 - 0.29 * warmth - 0.39 * night;
    // Align texels in the sun's own image plane, even at oblique sun angles.
    const angle = (h - 12) * 0.213;
    sun.position.set(-22 * sin(angle), 9 + 17 * max(0, cos(angle)), 10);
    right.crossVectors(sun.shadow.camera.up, sun.position).normalize();
    up.crossVectors(sun.position, right).normalize();
    focus.set(bunny.position.x, bunny.position.y, bunny.position.z);
    const { camera, mapSize } = sun.shadow;
    snap(right, camera.right - camera.left, mapSize.x);
    snap(up, camera.top - camera.bottom, mapSize.y);
    sun.target.position.copy(focus);
    sun.target.updateMatrixWorld();
    sun.position.add(focus);
    mats[0xffb53b].emissiveIntensity = 0.32 + lamps * 1.7;
    mats[0xffbf48].emissiveIntensity = 0.22 + lamps * 1.9;
    lampMat.opacity = 0.04 + lamps * 0.78;
    poolMat.opacity = lamps * 0.38;
    porch.intensity = lamps * 5;
    grassMat.color
      .set(0xffffff)
      .lerp(tint.set(0xffc787), warmth)
      .lerp(tint.set(0x686d92), night);
    leafMat.emissiveIntensity = 0.86 - 0.68 * night;
    field.emissiveIntensity = 1 - 0.78 * night;
    fireflies.visible = !rain && !cold;
    fireflies.material.opacity = 0.56 + night * 0.4;
    fireflies.material.size = 0.088 + night * 0.07;
    fireflies.position.set(
      0.64 * sin(seconds * 0.39),
      0.27 * sin(seconds * 0.7),
      0.63 * cos(seconds * 0.47),
    );
    butterflies.forEach((o) => (o.visible = !rain && !cold && night < 0.4));
    tintWater.value
      .set(rain ? 0xadc3d1 : 0xffffff)
      .lerp(tint.set(0xffb699), warmth)
      .lerp(tint.set(0x52669b), night);
    wet.value = cold
      ? 0
      : rain
        ? 1
        : [4, 7, 9].includes((D.day - 1) % 11)
          ? 1 - smooth(h, 6, 11)
          : 0;
    beams.value = rain
      ? 0
      : (0.019 + 0.043 * dawn + 0.032 * dusk) * (1 - night);
    return 1 - night;
  }
  return { update, draw };
}

// Depth-aware contact shading and short sun visibility integration.
// Lite and unsupported devices retain the native forward renderer.
function forestPass(beams) {
  if (!R.capabilities.isWebGL2) return () => R.render(S, C);
  const size = new T.Vector2(),
    pass = new T.Scene(),
    camera = new T.Camera();
  let target;
  const u = {
    beams,
    sceneMap: { value: null },
    depthMap: { value: null },
    shadeMap: { value: null },
    sunView: { value: sun.shadow.matrix },
    invProj: { value: C.projectionMatrixInverse },
    viewWorld: { value: C.matrixWorld },
    pixel: { value: new T.Vector2() },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    #include <packing>
    varying vec2 st;
    uniform sampler2D sceneMap,depthMap,shadeMap;
    uniform mat4 invProj,viewWorld,sunView;
    uniform float beams;
    uniform vec2 pixel;
    vec3 eye(vec2 uv){
      vec4 p=invProj*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
      return p.xyz/p.w;
    }
    void main(){
      vec3 c=texture2D(sceneMap,st).rgb;
      vec3 p=eye(st);
      vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,1.e-9));
      float ao=0.;
      if(p.z> -28.){
        vec2 dir=vec2(.8,.6);
        vec2 radius=min(vec2(.085),vec2(pixel.x/pixel.y,1.)*.38/max(.5,-p.z));
        for(int i=0;i<12;i++){
          vec3 d=eye(st+dir*radius*(float(i)+1.)/12.)-p;
          float r=length(d);
          ao+=max(0.,dot(n,d)/max(r,.001)-.12)*(1.-smoothstep(.05,.5,r));
          dir=mat2(-.737,.676,-.676,-.737)*dir;
        }
        c*=1.-min(.41,ao*.106)*(1.-smoothstep(16.,28.,-p.z));
      }
      if(beams>.001){
        vec3 ray=(viewWorld*vec4(normalize(p),0.)).xyz;
        float reach=min(18.,length(p));
        vec3 origin=viewWorld[3].xyz;
        vec3 start=(sunView*vec4(origin,1.)).xyz;
        vec3 delta=(sunView*vec4(ray*reach,0.)).xyz;
        float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        float sum=0.;
        for(int i=0;i<12;i++){
          float f=(float(i)+seed)/12.;
          vec3 q=start+f*delta;
          float h=origin.y+ray.y*reach*f;
          float depth=unpackRGBAToDepth(texture2D(shadeMap,q.xy));
          sum+=step(q.z-.00035,depth)*(1.-smoothstep(2.,8.,h));
        }
        c+=vec3(1.,.79,.46)*beams*reach*sum/216.;
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
  mat.onBeforeCompile = shader => studyGrade?.(shader);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  pass.add(quad);
  return () => {
    if (liteGraphics) {
      if (target) {
        target.dispose();
        target = null;
      }
      R.render(S, C);
      return;
    }
    R.getDrawingBufferSize(size);
    if (!target) {
      target = new T.WebGLRenderTarget(size.x, size.y, {
        colorSpace: T.SRGBColorSpace,
        depthTexture: new T.DepthTexture(size.x, size.y),
        samples: Math.min(2, R.capabilities.maxSamples),
      });
    }
    target.setSize(size.x, size.y);
    R.setRenderTarget(target);
    R.render(S, C);
    R.setRenderTarget(null);
    u.sceneMap.value = target.texture;
    u.depthMap.value = target.depthTexture;
    u.shadeMap.value = sun.shadow.map.texture;
    u.pixel.value.set(1 / size.x, 1 / size.y);
    R.render(pass, camera);
  };
}
