// V7.0–7.4. Build in local coordinates before the world's static batching pass.
function makeJoinery(){
  const tile=new T.BoxGeometry(1,1,1,3,2,8), v=tile.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i)
    v.setXYZ(i,x*(1-.09*(2*z)**6),v.getY(i)+.31*cos(z*PI),z)
  }
  tile.computeVertexNormals()
  const ring=new T.TorusGeometry(1,.075,6,32)
  function lamp(p,x,y,z){
    L(p,dark,x,y+.24,z,.035,.22)
    shape(p,cone,0x426059,x,y+.18,z,.218,.174,.218)
    L(p,0xffb53b,x,y,z,.132,.253)
    L(p,dark,x,y-.145,z,.158,.055)
    for(let a=0;a<4;a++)L(p,wood,x+.135*cos(a*PI/2),y,z+.135*sin(a*PI/2),.016,.255)
  }
  function facade(p,shop){
    const trim=shop?0x557563:0x9e5231
    // Purlins, clay ridge caps, limewashed chimney and corbel.
    for(let n=-6;n<=6;n++)L(p,0xb95c38,0,5.17,n*.379,.178,.365).rotation.x=PI/2
    for(let i=0;i<6;i++){
      const y=4.56+i*.154
      B(p,i%3===1?0xb09c7c:0xe2c295,1.59,y,-.5,.694,.148,.715)
      B(p,0x94836a,1.59+.14*sin(i*4),y,-.136,.26,.12,.03)
    }
    L(p,0xb24920,1.59,5.657,-.5,.215,.27)
    L(p,0x694635,1.59,5.8,-.5,.242,.064)
    for(const s of [-1,1]){
      B(p,wood,s*1.25,3.47,2.015,.104,.95,.098)
      B(p,wood,s*1.84,3.22,2.016,.092,.76,.097).rotation.z=s*.79
      B(p,wood,s*2.69,2.78,2.18,.14,.52,.14).rotation.x=-.72
      for(let j=0;j<3;j++)B(p,0xb09c7c,2.66*s,.18+.282*j,2.026,j===1?.32:.44,.249,.19)
    }
    shape(p,ring,trim,0,3.6,2.115,.448,.448,.448)
    if(shop){
      // A carved seed sign facing the approach from the bridge.
      const sign=group(p,2.73,2.3,2.53)
      sign.rotation.y=.59
      B(sign,dark,0,.645,0,1.15,.088,.117)
      B(p,wood,2.63,2.96,2.32,.14,.135,.91)
      for(const s of [-1,1])L(sign,dark,s*.276,.425,0,.017,.388)
      E(sign,wood,0,0,0,.608,.455,.077)
      E(sign,trim,0,0,.037,.552,.399,.068)
      L(sign,milk,0,-.084,.114,.022,.239)
      for(const s of [-1,1])E(sign,milk,s*.119,.095,.113,.082,.176,.029).rotation.z=-s*.8
      B(p,wood,-2.57,2.52,2.37,.104,.12,.79)
      lamp(p,-2.57,2.12,2.69)
      for(let j=0;j<2;j++){
        B(p,wood,0,1.49+j*.56,2.208,3.7,.082,.26)
        for(let i=-4;i<=4;i++){
          const x=i*.387,y=1.68+j*.56
          L(p,[0xd79047,0x87983f,0x9e5231,milk][(i+4+j)%4],x,y,2.207,.114,.29)
          L(p,dark,x,y+.16,2.207,.099,.043)
          B(p,milk,x,y,2.32,.115,.084,.012)
        }
      }
      return
    }
    // Roofed entry and a little round glass panel in the door.
    for(const s of [-1,1]){
      B(p,wood,-.84+s*.95,2.32,2.371,.107,.956,.121).rotation.x=.67
      B(p,dark,-.84+s*.566,2.835,2.508,1.29,.132,1.085).rotation.z=-s*.39
      for(let j=0;j<4;j++)shape(p,tile,0xb95c38,-.84+s*.566,2.936,2.112+j*.269,1.33,.105,.269).rotation.z=-s*.39
    }
    E(p,0xffb53b,-.84,1.507,2.121,.233,.233,.033)
    shape(p,ring,dark,-.84,1.507,2.168,.253,.253,.253)
    for(let j=0;j<2;j++)B(p,wood,-.84,1.507,2.174,.43,.036,.028).rotation.z=j*PI/2
    B(p,dark,.098,2.355,2.32,.089,.106,.58)
    lamp(p,.098,1.98,2.536)
    for(const s of [-1,1])for(let j=0;j<6;j++)
      B(p,0xb96b46,1.19+s*.94,1.244+.132*j,2.151,.396,.079,.064).rotation.x=.33
  }
  function crossing(p,z,half,deck){
    for(const s of [-1,1]){
      const pts=[]
      for(let i=-8;i<=8;i++){
        const x=i*.304
        pts.push(new T.Vector3(x,deck(x,z)+.794,s*half))
      }
      const rail=new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.083,8)
      shape(p,rail,0xb57948,0,0,0,1,1,1)
      for(const end of [-1,1]){
        const x=end*2.43,y=deck(x,z)
        for(let i=0;i<3;i++)L(p,0xd89b61,x,y+.57+i*.041,s*half,.143,.035)
        if(z===1 && s===end){
          L(p,wood,x,y+1.165,s*half,.068,.483)
          B(p,dark,x,y+1.39,s*(half+.208),.095,.081,.548)
          lamp(p,x,y+1.027,s*(half+.411))
        }
        for(let j=0;j<4;j++)E(p,j%2?green:0x87983f,x-end*j*.122,y+.018-j*.057,s*(half+.121),.125,.065,.084).rotation.z=end*.55
      }
    }
  }
  return {tile,facade,crossing}
}

function cottageLife(home){
  const dial=group(home,0,2.84,-3.47)
  for(const [r,z,c] of [[.464,0,dark],[.415,.078,brass],[.375,.123,milk]])
    L(dial,c,0,0,z,r,.095).rotation.x=PI/2
  for(let j=0;j<12;j++){
    const a=j*PI/6
    E(dial,dark,.31*sin(a),.31*cos(a),.176,j%3?.016:.029)
  }
  const minute=group(dial), hour=group(dial)
  B(minute,dark,0,.115,.194,.025,.29,.02)
  B(hour,dark,0,.078,.216,.039,.19,.02)
  E(dial,brass,0,0,.23,.04)
  const steam=[]
  for(let x of [-.21,.87]){
    const steamMat=new T.LineBasicMaterial({color:0xfff7da,transparent:true,opacity:.34,depthWrite:false})
    const line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(42),3)),steamMat)
    home.add(line)
    line.position.set(x,1.09,.26)
    steam.push(line)
  }
  for(let x of [-3.49,3.5]){
    const pot=group(home,x+.52,1.49,-3.65)
    L(pot,0xb45134,0,.11,0,.139,.22)
    L(pot,0xdb8152,0,.214,0,.161,.067)
    for(let i=0;i<8;i++){
      let a=i*2.4
      const frond=group(pot,0,.21,0)
      frond.rotation.y=a
      E(frond,i%2?0x708342:0x97ac60,.092,.129,0,.061,.19,.035).rotation.z=-.44-i*.081
    }
  }
  return (t)=>{
    const h=6+D.clock/120, dusk=Math.min(1,Math.max(0,(h-16)/3.5))
    hour.rotation.z=-h*PI/6
    minute.rotation.z=-h*2*PI
    daylight.intensity=(wetDay()?1.1:1.87)*(1-.79*dusk)
    daylight.color.set(wetDay()?0xd6e4ff:0xffe3b5).lerp(new T.Color(0xde8f67),dusk)
    const pane=mats[0xffe998]
    pane.color.set(wetDay()?0xa4bfc5:0xffe998).lerp(new T.Color(0x47577e),dusk)
    pane.emissive.copy(pane.color).multiplyScalar(.59-.42*dusk)
    steam.forEach((line,i)=>{
      const v=line.geometry.attributes.position
      for(let j=0;j<v.count;j++)v.setXYZ(j,.005*j*sin(j*.42-t*.002+i),.029*j,0)
      v.needsUpdate=true
      line.material.opacity=.2+.11*sin(i+t*.002)
    })
  }
}

function meadowWeather(){
  const points=new T.BufferAttribute(new Float32Array(rainPositions.length*2),3)
  const drops=new T.LineSegments(new T.BufferGeometry().setAttribute('position',points),
    new T.LineBasicMaterial({color:0xe8f8ff,opacity:.38,transparent:true,depthWrite:false}))
  const leaves=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xffceb8}),64)
  const obj=new T.Object3D()
  drops.frustumCulled=leaves.frustumCulled=false
  S.add(drops,leaves)
  const wrap=(v)=>v-24*Math.floor((v+12)/24)
  return (s,p,cold)=>{
    const k=season(), wet=wetDay(), h=6+D.clock/120
    const dawn=Math.max(0,1-(h-6)/3), dusk=Math.max(0,1-Math.abs(h-18)/1.8)
    S.fog.density+=dawn*(cold?.009:.004)
    if(!wet)S.fog.color.lerp(new T.Color(cold?0xaabdda:0xffad8b),.22*dusk)
    rain.visible=cold&&wet
    drops.visible=wet&&!cold
    if(wet){
      rain.position.x+=.65*sin(s*.84)
      rain.material.size=.063
      drops.position.copy(p)
      if(!cold){
        for(let j=0;j<rainPositions.length;j+=3){
          const x=rainPositions[j],y=rainPositions[j+1],z=rainPositions[j+2]
          points.setXYZ(j/3*2,x,y,z)
          points.setXYZ(j/3*2+1,x-.041,y+.21+.046*sin(j),z)
        }
        points.needsUpdate=true
      }
    }
    leaves.visible=!wet&&!cold
    if(!leaves.visible)return
    leaves.material.color.set([0xffc9bb,0xffed94,0xdb7629][k])
    leaves.count=liteGraphics?18:48
    const r=[.047,.018,.074][k]
    for(let i=0;i<leaves.count;i++){
      const phase=i*19.63+s, a=(i*.618+s*.081)%1
      obj.position.set(p.x+wrap(i*7.77+s*.43-p.x),k===1?1.2+.72*sin(phase):7*(1-a),p.z+wrap(i*11.2+sin(phase)-p.z))
      obj.rotation.set(phase,i+2*s,i+s)
      const scale=r*(k===1?.67+.33*cos(phase):sin(a*PI))
      obj.scale.set(scale,scale*.59,scale*.17)
      obj.updateMatrix()
      leaves.setMatrixAt(i,obj.matrix)
    }
    leaves.instanceMatrix.needsUpdate=true
  }
}
