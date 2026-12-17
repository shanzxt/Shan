import * as THREE from "three"
import { NOISE, SKY, OUT, DEEP } from "./glsl"
import { FULL, at } from "./days"

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const damp = (a, b, l, dt) => mix(a, b, 1 - Math.exp(-l * dt))
const R = 10 // the pond is 20 m wide
const DEPTH = 4.2
// The same seed every time: the pond is always the same pond.
function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const edge = (a) => R * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 4) + 0.02 * Math.sin(a * 9))
const EDGE = `float edge(float a){return ${R.toFixed(1)}*(1.+.05*sin(a*3.+1.)+.035*sin(a*5.+4.)+.02*sin(a*9.));}`
const FIRST = [0.55, -1.2]

export function startPond({ canvas, calm, screens, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.toneMapping = THREE.NoToneMapping
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace // the shaders write display colours themselves
  const scene = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(42, 1, 0.02, 400)
  const U = {
    uTime: { value: 0 },
    uDawn: { value: 0 },
    uSun: { value: new THREE.Vector3(0, 0, -1) },
    uUnder: { value: 0 },
    uN: { value: 0 },
    uFlow: { value: 0 },
    uBloom: { value: 0 },
    uRip: { value: Array.from({ length: 10 }, () => new THREE.Vector3(0, 0, -99)) },
  }
  const add = (geo, opt) => {
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        ...opt,
        uniforms: U,
        vertexShader: NOISE + (opt.vertexShader || ""),
        fragmentShader: `${NOISE}${SKY}${DEEP}${opt.fragmentShader}`,
      }),
    )
    m.frustumCulled = false
    scene.add(m)
    return m
  }

  // ---- sky
  const dome = add(new THREE.SphereGeometry(200, 48, 32), {
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: "varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}",
    fragmentShader: `varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=uUnder>.5?deep(d):sky(d,0.);gl_FragColor=vec4(c,1.);${OUT}}`,
  })
  dome.renderOrder = -2

  // ---- water
  const WAVE = `
  uniform vec3 uRip[10];
  vec3 wave(vec2 p,float far){
   vec2 g=vec2(0.);float t=uTime;
   g+=vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*1.7+t*.55)*.010+vec2(-.5,.86)*cos(dot(p,vec2(-.5,.86))*2.9+t*.7)*.009;
   float n=n2(p*1.9+t*.12)-n2(p*1.9+vec2(.25,0.)+t*.12),m=n2(p*1.9+t*.12)-n2(p*1.9+vec2(0.,.25)+t*.12);g+=vec2(n,m)*.055;
   n=n2(p*7.-t*.25)-n2(p*7.+vec2(.3,0.)-t*.25);m=n2(p*7.-t*.25)-n2(p*7.+vec2(0.,.3)-t*.25);g+=vec2(n,m)*.030*(1.-far);
   for(int i=0;i<10;i++){float a=uTime-uRip[i].z;if(a>0.&&a<5.){vec2 d=p-uRip[i].xy;float r=length(d),w=r-a*.62;g+=d/max(r,.02)*sin(w*30.)*exp(-w*w*26.)*exp(-a*.95)*.20*min(1.,a*4.);}}
   return normalize(vec3(-g.x,1.,-g.y));}`
  const water = add(new THREE.CircleGeometry(R * 1.14, 96).rotateX(-Math.PI / 2), {
    side: THREE.DoubleSide,
    vertexShader: "varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}",
    fragmentShader: `varying vec3 vW;uniform float uN;${WAVE}${EDGE}
    void main(){
     vec3 V=normalize(vW-cameraPosition);float l=length(vW-cameraPosition);vec3 n=wave(vW.xz,clamp(l/14.,0.,1.));vec3 c;
     if(uUnder>.5){ // seen from below: a bright window straight up, a mirror at the sides
      vec3 rf=refract(V,-n,1.33);float w=dot(rf,rf);
      vec3 s=w>0.?sky(normalize(vec3(rf.x,max(rf.y,.02),rf.z)),1.)*(1.25+uDawn)+vec3(.05,.09,.07):vec3(0.);
      c=mix(deep(reflect(V,-n))*1.15,s,w>0.?smoothstep(0.,.35,rf.y):0.);c=murk(c,vW);
     }else{
      vec3 r=reflect(V,n);r.y=abs(r.y)+.004;float f=.03+.97*pow(1.-clamp(dot(-V,n),0.,1.),4.2);
      vec3 body=mix(vec3(.0025,.0125,.0135),vec3(.012,.040,.034),uDawn);
      float e=length(vW.xz)/edge(atan(vW.z,vW.x));body=mix(body,body*2.3+vec3(.004,.006,.002),smoothstep(.80,1.02,e));
      float shade=mix(1.,.30,smoothstep(1800.,2816.,uN)); // leaves close the sky
      c=mix(body,sky(normalize(r),.6+.4*clamp(l/12.,0.,1.))*shade,f);
      c+=vec3(1.,.72,.42)*pow(max(dot(normalize(r),uSun),0.),240.)*1.6*shade*shade*smoothstep(.3,.9,uDawn);
      c=mist(c,vW);
     }
     gl_FragColor=vec4(c,1.);${OUT}}`,
  })

  // ---- bank and reeds
  {
    const g = new THREE.RingGeometry(1, 2, 160, 14)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getY(i), p.getX(i))
      const k = Math.hypot(p.getX(i), p.getY(i)) - 1
      const r = edge(a) * 0.985 + k * k * 60
      const y = -0.12 + 0.34 * smooth(0, 0.22, k) + 0.5 * smooth(0.2, 1, k)
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r)
    }
    add(g, {
      side: THREE.DoubleSide,
      vertexShader: "varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 vW;void main(){float n=n2(vW.xz*1.3)*.5+n2(vW.xz*5.)*.3+n2(vW.xz*19.)*.2;
       vec3 c=mix(vec3(.0030,.0105,.0085),vec3(.026,.040,.012),uDawn)*(.35+1.3*n);gl_FragColor=vec4(air(c,vW),1.);${OUT}}`,
    })
    const n = 5200
    const rnd = rng(77)
    const blade = new THREE.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0)
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = blade.index
    geo.setAttribute("position", blade.attributes.position)
    const A = new Float32Array(n * 4)
    const B = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      const clump = rnd() < 0.8
      const c = clump ? Math.floor(rnd() * 64) : 0
      let a = clump ? h(c) * Math.PI * 2 + (rnd() + rnd() - 1) * 0.13 : rnd() * Math.PI * 2
      const r = edge(a) * 1.0 + (clump ? rnd() * 0.9 : rnd() * 3.4) - 0.12
      // the side where we stand stays open
      const near = Math.max(0, Math.sin(a))
      A.set([Math.cos(a) * r, Math.sin(a) * r, (clump ? 0.55 + 1.15 * h(c + 9) : 0.28) * (0.55 + 0.6 * rnd()) * (1 - 0.72 * smooth(0.35, 0.9, near)), rnd() * 6.28], i * 4)
      B.set([0.012 + rnd() * 0.02, rnd()], i * 2)
    }
    geo.setAttribute("iA", new THREE.InstancedBufferAttribute(A, 4))
    geo.setAttribute("iB", new THREE.InstancedBufferAttribute(B, 2))
    geo.instanceCount = n
    const reeds = add(geo, {
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iA;attribute vec2 iB;uniform float uTime;varying vec3 vW;varying float vY,vH;
      void main(){float y=position.y,b=iA.w;vec3 p=vec3(position.x*iB.x*(1.-y*.92),0.,0.);p.xz=vec2(cos(b)*p.x,sin(b)*p.x);
       float bend=(.12+.55*iB.y)*y*y*iA.z;float wind=sin(uTime*.9+iA.x*.7+iA.y*.5)*.05*y*y*iA.z;
       p+=vec3(sin(b)*bend+wind,y*iA.z*(1.-.12*iB.y*y),-cos(b)*bend);vW=p+vec3(iA.x,.02,iA.y);vY=y;vH=iB.y;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `varying vec3 vW;varying float vY,vH;void main(){vec3 V=normalize(vW-cameraPosition);
       vec3 c=mix(vec3(.004,.014,.011),mix(vec3(.030,.055,.016),vec3(.075,.085,.022),vH),uDawn)*(.35+.9*vY);
       c+=vec3(1.,.60,.24)*pow(max(dot(V,uSun),0.),6.)*.22*uDawn*vY;gl_FragColor=vec4(air(c,vW),1.);${OUT}}`,
    })
    reeds.name = "reeds"
  }

  // ---- the leaves. Rank says on which day a leaf arrives.
  const leaves = []
  {
    const rnd = rng(2026)
    const s = 0.352
    const pts = []
    for (let j = -40; j <= 40; j++)
      for (let i = -40; i <= 40; i++) {
        const x = (i + (j & 1) * 0.5) * s + (rnd() - 0.5) * 0.15
        const z = j * s * 0.866 + (rnd() - 0.5) * 0.15
        const d = Math.hypot(x, z) / edge(Math.atan2(z, x))
        if (d < 0.985) pts.push([x, z, d])
      }
    pts.sort((a, b) => Math.hypot(a[0] - FIRST[0], a[1] - FIRST[1]) - Math.hypot(b[0] - FIRST[0], b[1] - FIRST[1]))
    pts[0][0] = FIRST[0]
    pts[0][1] = FIRST[1]
    const first = pts.shift()
    // near the first leaf a little earlier, but always spread over the pond
    pts.forEach((p) => (p[3] = rnd() + 0.55 * (Math.hypot(p[0] - FIRST[0], p[1] - FIRST[1]) / R) ** 2))
    pts.sort((a, b) => a[3] - b[3])
    // the first 44 keep a distance, so each one is seen
    const early = []
    const rest = []
    for (const p of pts)
      (early.length < 43 && p[2] < 0.82 && early.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.35) && Math.hypot(p[0] - first[0], p[1] - first[1]) > 1.2 ? early : rest).push(p)
    leaves.push(first, ...early, ...rest)
  }
  const COUNT = leaves.length
  const PER = COUNT / FULL // the real pond holds a few more or less than 2816 places
  {
    const A = 26
    const V = []
    const I = []
    const rings = [0.02, 0.3, 0.62, 0.88, 1]
    const notch = 0.16
    for (const r of rings)
      for (let i = 0; i <= A; i++) {
        const t = notch + (i / A) * (Math.PI * 2 - notch * 2)
        const q = r * (1 + 0.025 * Math.sin(t * 5) * r)
        V.push(Math.cos(t) * q, 0.02 * r ** 5 + 0.006 * Math.sin(t * 7) * r ** 4, Math.sin(t) * q)
      }
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < A; i++) {
        const a = j * (A + 1) + i
        I.push(a, a + A + 1, a + 1, a + 1, a + A + 1, a + A + 2)
      }
    const g = new THREE.InstancedBufferGeometry()
    g.setIndex(I)
    g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3))
    const rnd = rng(5)
    const a = new Float32Array(COUNT * 4)
    const b = new Float32Array(COUNT * 3)
    leaves.forEach((p, i) => {
      a.set([p[0], p[1], i ? 0.185 + rnd() * 0.075 : 0.24, i ? rnd() * 6.28 : 2.2], i * 4)
      b.set([i / PER, rnd(), 0.004 + rnd() * 0.05], i * 3)
    })
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4))
    g.setAttribute("iB", new THREE.InstancedBufferAttribute(b, 3))
    g.instanceCount = COUNT
    const pads = add(g, {
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iA;attribute vec3 iB;uniform float uN,uTime,uUnder;varying vec3 vW,vN;varying vec2 vP;varying float vH,vF;
      void main(){float k=iB.x<.5?max(.17,sqrt(min(1.,uN))):smoothstep(0.,1.,(uN-iB.x)/(iB.x*.30+.5));k*=iA.z*(1.+.42*smoothstep(1500.,2816.,uN));
       float c=cos(iA.w),s=sin(iA.w);vec3 p=position;p.xz=mat2(c,s,-s,c)*p.xz;
       float tx=sin(uTime*.7+iA.x*2.)*.010,tz=cos(uTime*.6+iA.y*2.)*.010;
       vec3 q=p*k;q.y=p.y*k+(p.x*tx+p.z*tz)*k;vW=q+vec3(iA.x,iB.z+.004*sin(uTime*.8+iA.x+iA.y),iA.y);
       vW.y-=uUnder*.075; // seen from below, the leaf hangs under the surface
       float r=length(position.xz);vN=normalize(vec3(-p.x*.20*r*r*r+tx,1.,-p.z*.20*r*r*r+tz));vP=position.xz;vH=iB.y;vF=iB.x;
       gl_Position=projectionMatrix*viewMatrix*vec4(k<.001?vec3(0.,-50.,0.):vW,1.);}`,
      fragmentShader: `uniform float uFlow;varying vec3 vW,vN;varying vec2 vP;varying float vH,vF;
      void main(){float r=length(vP),a=atan(vP.y,vP.x);vec3 V=normalize(vW-cameraPosition);
       float lod=exp(-length(vW-cameraPosition)*.16);
       float vein=smoothstep(.10,.0,abs(fract(a*2.5464+.5)-.5)*r*1.4)*smoothstep(1.,.25,r);float cell=n2(vP*9.+vH*40.);
       vec3 g=mix(vec3(.020,.075,.028),vec3(.075,.135,.030),vH);g=mix(g,g*vec3(1.25,1.18,.9),cell*.5);
       g=mix(g,vec3(.135,.200,.075),vein*.50*lod);g=mix(g,vec3(.160,.070,.030),smoothstep(.90,1.,r)*(.35+.45*vH));
       vec3 c;
       if(uUnder>.5){c=vec3(.020,.060,.022)+g*(1.2+uDawn)*(.5+vein);c=murk(c,vW);c+=(vec3(1.,.56,.14)*(.20+.5*vein+.5*smoothstep(.80,1.,r))*uFlow+vec3(.05,.12,.04))*exp(-length(vW-cameraPosition)*.05);}
       else{vec3 n=normalize(vN+vec3(cell-.5,0.,n2(vP*9.+7.)-.5)*.10);
        vec3 amb=mix(zenith()*1.7+horizon()*.35,horizon()*.55+zenith()*1.2,.4);float sun=max(dot(n,normalize(uSun+vec3(0.,.16,0.))),0.);
        c=g*(amb*2.3+vec3(.02,.035,.035)+vec3(1.6,.85,.34)*sun*1.7*smoothstep(.25,1.,uDawn));c+=vec3(1.,.50,.14)*smoothstep(.93,1.,r)*pow(max(dot(V,uSun),0.),3.)*.16*smoothstep(.6,1.,uDawn);c*=mix(1.,.50,smoothstep(.82,1.,uDawn));
        vec3 rf=reflect(V,n);rf.y=abs(rf.y);float f=.03+.26*pow(1.-clamp(dot(-V,n),0.,1.),4.);c+=sky(normalize(rf),1.)*f*(.55+.45*vH);
        // the first leaf is the one to watch: a little light of its own before dawn
        if(vF<.5)c+=vec3(.95,.62,.22)*(.10+.18*vein+.35*smoothstep(.86,1.,r))*(1.-smoothstep(.45,.8,uDawn));
        c=mist(c,vW);}
       gl_FragColor=vec4(c,1.);${OUT}}`,
    })
    pads.renderOrder = 1
  }

  // ---- stems and two roots: 41 leaves drink from one root, 3 from the other
  const ROOT = [new THREE.Vector3(1.5, -DEPTH + 0.25, -0.8), new THREE.Vector3(4.15, -DEPTH + 0.25, 0.5)]
  {
    const tube = new THREE.CylinderGeometry(1, 1, 1, 6, 40, true).translate(0, 0.5, 0)
    const g = new THREE.InstancedBufferGeometry()
    g.index = tube.index
    g.setAttribute("position", tube.attributes.position)
    const a = new Float32Array(44 * 4)
    const second = leaves.slice(1, 44).map((p, i) => [Math.hypot(p[0] - ROOT[1].x, p[1] - ROOT[1].z), i + 1]).sort((x, y) => x[0] - y[0]).slice(0, 3).map((x) => x[1])
    for (let i = 0; i < 44; i++) a.set([leaves[i][0], leaves[i][1], second.includes(i) ? 1 : 0, (i * 0.618) % 1], i * 4)
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4))
    g.instanceCount = 44
    U.uR0 = { value: ROOT[0] }
    U.uR1 = { value: ROOT[1] }
    const stems = add(g, {
      vertexShader: `attribute vec4 iA;uniform vec3 uR0,uR1;uniform float uTime;varying vec3 vW,vN;varying float vT,vB,vS;
      vec3 cv(float t){vec3 r=iA.z<.5?uR0:uR1;vec3 a=vec3(iA.x,-.005,iA.y),d=mix(a,r,.22)+vec3(sin(iA.w*40.)*.25,-1.15-iA.w*.5,cos(iA.w*40.)*.25),e=mix(a,r,.955);e.y=r.y+1.9+.7*iA.w;
       float u=1.-t;vec3 p=u*u*u*a+3.*u*u*t*d+3.*u*t*t*e+t*t*t*r;p.xz+=vec2(sin(uTime*.35+iA.w*20.+t*4.),cos(uTime*.3+iA.w*30.+t*3.))*.06*sin(t*3.1416);return p;}
      void main(){float t=1.-position.y;vec3 p=cv(t),d=normalize(cv(t+.01)-cv(t-.01)),x=normalize(cross(d,vec3(.3,0.,1.))),y=cross(d,x);
       float w=mix(.010,.026,t);vN=x*position.x+y*position.z;vW=p+vN*w;vT=t;vB=iA.z;vS=iA.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `uniform float uFlow;varying vec3 vW,vN;varying float vT,vB,vS;void main(){
       vec3 c=mix(vec3(.018,.055,.030),vec3(.060,.045,.020),vT)*(.5+.5*vN.y+.6);
       float head=uFlow*1.5-vS*.4,on=smoothstep(head,head-.10,vT);vec3 k=vB<.5?vec3(1.,.56,.14):vec3(.46,.92,.74);
       c=murk(c,vW);c+=k*on*(.16+.55*vT*vT)+k*smoothstep(.07,.0,abs(vT-head))*.9*step(vT,1.);
       gl_FragColor=vec4(c,1.);${OUT}}`,
    })
    stems.name = "stems"
    // the two roots
    const rg = new THREE.InstancedBufferGeometry()
    const kn = new THREE.IcosahedronGeometry(1, 5)
    rg.setAttribute("position", kn.attributes.position)
    rg.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array([...ROOT[0], 0.44, ...ROOT[1], 0.2]), 4))
    rg.setAttribute("iB", new THREE.InstancedBufferAttribute(new Float32Array([0, 1]), 1))
    rg.instanceCount = 2
    add(rg, {
      vertexShader: `attribute vec4 iA;attribute float iB;varying vec3 vW,vN;varying float vB;void main(){vec3 n=normalize(position);float k=.75+.5*n2(n.xz*3.+n.y*2.+iB*9.)+.18*n2(n.xy*9.);vec3 p=n*k*iA.w*vec3(1.35,.62,1.);vN=n;vB=iB;vW=p+iA.xyz-vec3(0.,.12,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `uniform float uFlow;varying vec3 vW,vN;varying float vB;void main(){float n=n2(vW.xz*14.+vW.y*9.);vec3 k=vB<.5?vec3(1.,.56,.14):vec3(.46,.92,.74);vec3 c=murk(mix(vec3(.030,.030,.014),vec3(.075,.060,.028),n)*(.5+.6*vN.y+.5),vW);c+=k*smoothstep(.55,1.,uFlow)*(.10+.55*pow(max(vN.y,0.),2.)+.35*n*n);gl_FragColor=vec4(c,1.);${OUT}}`,
    })
    // the bed of the pond
    const bed = new THREE.CircleGeometry(R * 1.2, 48).rotateX(-Math.PI / 2).translate(0, -DEPTH, 0)
    add(bed, {
      vertexShader: "varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float uFlow;uniform vec3 uR0,uR1;varying vec3 vW;void main(){float n=n2(vW.xz*1.2)*.5+n2(vW.xz*5.)*.3+n2(vW.xz*21.)*.2;vec3 c=vec3(.020,.030,.018)*(.4+1.2*n);
       float g0=exp(-length(vW.xz-uR0.xz)*1.1),g1=exp(-length(vW.xz-uR1.xz)*1.6);c+=(vec3(1.,.56,.14)*g0*.22+vec3(.46,.92,.74)*g1*.13)*smoothstep(.5,1.,uFlow)*(.4+n);gl_FragColor=vec4(murk(c,vW),1.);${OUT}}`,
    })
  }

  // ---- light shafts and dust under the water
  const under = new THREE.Group()
  scene.add(under)
  {
    const n = 14
    const p = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)
    const g = new THREE.InstancedBufferGeometry()
    g.index = p.index
    g.setAttribute("position", p.attributes.position)
    g.setAttribute("uv", p.attributes.uv)
    const rnd = rng(31)
    const a = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) a.set([(rnd() - 0.5) * 15, (rnd() - 0.5) * 12 - 2, 0.4 + rnd() * 1.1, rnd()], i * 4)
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4))
    g.instanceCount = n
    const m = add(g, {
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 iA;varying vec2 vU;varying float vS;void main(){vec3 side=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 o=vec3(iA.x,0.,iA.y);vec3 p=o+side*position.x*iA.z*(1.-position.y*.9)+vec3(.35,1.,.25)*position.y*4.2;vU=uv;vS=iA.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vU;varying float vS;void main(){float e=smoothstep(0.,.5,vU.x)*smoothstep(1.,.5,vU.x);float f=pow(vU.y,1.6)*smoothstep(1.,.93,vU.y);float w=.55+.45*sin(uTime*.4+vS*30.);gl_FragColor=vec4(mix(vec3(.10,.26,.20),vec3(.42,.36,.16),uDawn)*e*f*w*.28,1.);}`,
    })
    under.add(m)
    const k = 260
    const P = new Float32Array(k * 3)
    for (let i = 0; i < k; i++) P.set([(rnd() - 0.5) * 12, -rnd() * 4, (rnd() - 0.5) * 10], i * 3)
    const pg = new THREE.BufferGeometry()
    pg.setAttribute("position", new THREE.BufferAttribute(P, 3))
    const dust = new THREE.Points(
      pg,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: "uniform float uTime;varying float vA;void main(){vec3 p=position;p.x+=sin(uTime*.1+p.z*3.)*.3;p.y=-mod(-p.y+uTime*.02,4.);vec4 m=viewMatrix*vec4(p,1.);vA=smoothstep(7.,2.,-m.z)*smoothstep(.2,.9,-m.z);gl_PointSize=min(7.,9./-m.z);gl_Position=projectionMatrix*m;}",
        fragmentShader: "varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.5,.62,.45)*smoothstep(.5,.0,d)*vA*.35,1.);}",
      }),
    )
    dust.frustumCulled = false
    under.add(dust)
  }

  // ---- the flowers of the last day
  {
    const V = []
    const N = []
    const D = []
    const I = []
    const ringsOf = [
      [8, 1.42, 1.0, 0.4, 0],
      [8, 1.12, 1.0, 0.4, 0.5],
      [8, 0.82, 0.93, 0.37, 0.2],
      [7, 0.54, 0.82, 0.33, 0.6],
      [5, 0.3, 0.66, 0.27, 0.1],
    ]
    const nu = 8
    const nv = 12
    ringsOf.forEach(([n, open, len, wid, off], ring) => {
      for (let k = 0; k < n; k++) {
        const base = V.length / 3
        const az = ((k + off) / n) * Math.PI * 2
        for (let j = 0; j <= nv; j++)
          for (let i = 0; i <= nu; i++) {
            const v = j / nv
            const u = (i / nu) * 2 - 1
            const w = wid * 1.12 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v * 0.965 + 0.03, 1.12))), 0.74) * (0.45 + 0.55 * smooth(0, 0.4, v))
            // local petal: x across, y along, z = cup
            V.push(u * w * 0.78, v * len, 0.4 * v * v - 0.12 * Math.sin(v * Math.PI) + 0.42 * u * u * w)
            N.push(u, v, ring / 4)
            D.push(az, open + (h(k * 3 + ring) - 0.5) * 0.12)
          }
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const a = base + j * (nu + 1) + i
            I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1)
          }
      }
    })
    // the heart: a small cup with seeds
    const pod = new THREE.CylinderGeometry(0.15, 0.08, 0.2, 20, 2).translate(0, 0.16, 0).toNonIndexed()
    const pb = V.length / 3
    for (let i = 0; i < pod.attributes.position.count; i++) {
      V.push(pod.attributes.position.getX(i), pod.attributes.position.getY(i), pod.attributes.position.getZ(i))
      N.push(0, 0, 2)
      D.push(0, 0)
      I.push(pb + i)
    }
    const g = new THREE.InstancedBufferGeometry()
    g.setIndex(I)
    g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3))
    g.setAttribute("aN", new THREE.Float32BufferAttribute(N, 3))
    g.setAttribute("aD", new THREE.Float32BufferAttribute(D, 2))
    const rnd = rng(8)
    const L = [[1.16, 5.7, 0.3, 0.05, 0.03]]
    L.push([FIRST[0] - 0.1, FIRST[1] + 0.3, 0.26, 0, 0.16])
    while (L.length < 74) {
      const a = rnd() * 6.283
      const r = Math.sqrt(rnd()) * R * 0.88
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      if (z > 1.5 && x > -4.5 && x < 2.8) continue
      if (L.every((q) => Math.hypot(q[0] - x, q[1] - z) > 0.8)) L.push([x, z, 0.15 + rnd() * 0.09, rnd() * 0.75, 0.02 + rnd() * 0.13])
    }
    const a = new Float32Array(L.length * 4)
    const b = new Float32Array(L.length * 2)
    L.forEach((q, i) => {
      a.set([q[0], q[4], q[1], q[2]], i * 4)
      b.set([q[3], rnd() * 6.28], i * 2)
    })
    g.setAttribute("iA", new THREE.InstancedBufferAttribute(a, 4))
    g.setAttribute("iB", new THREE.InstancedBufferAttribute(b, 2))
    g.instanceCount = L.length
    const fl = add(g, {
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aN;attribute vec2 aD;attribute vec4 iA;attribute vec2 iB;uniform float uBloom,uTime;varying vec3 vW,vN,vQ;varying float vO;
      void main(){float o=clamp(uBloom*2.-iB.x,0.,1.);o=o*o*(3.-2.*o);vO=o;float up=smoothstep(0.,.3,uBloom*2.4-iB.x*.6);vec3 p=position;vec3 n;
       if(aN.z<1.5){float t=mix(.07+.05*aN.z,aD.y,o*(1.-.10*iB.x));float curl=mix(.55,.0,o)*p.y*p.y;p.z-=curl*.5;
        float c=cos(t),s=sin(t);vec3 q=vec3(p.x*mix(.62,1.,o),p.y*c-p.z*s*1.,0.);q=vec3(q.x,p.y*c+p.z*s,-(p.y*s)+p.z*c);q.z=-q.z;
        vec3 m=normalize(vec3(-aN.x*.75,s,-c));float a=aD.x,ca=cos(a),sa=sin(a);q.z+=.07;p=vec3(ca*q.x+sa*q.z,q.y,-sa*q.x+ca*q.z);n=vec3(ca*m.x+sa*m.z,m.y,-sa*m.x+ca*m.z);
       }else n=vec3(0.,1.,0.);
       float r=iB.y,c=cos(r),s=sin(r);p.xz=mat2(c,s,-s,c)*p.xz;n.xz=mat2(c,s,-s,c)*n.xz;
       p*=iA.w*up;p.x+=sin(uTime*.5+iA.x)*.01;vW=p+iA.xyz-vec3(0.,(1.-up)*.3,0.);vN=n;vQ=aN;gl_Position=projectionMatrix*viewMatrix*vec4(up<.01?vec3(0.,-50.,0.):vW,1.);}`,
      fragmentShader: `varying vec3 vW,vN,vQ;varying float vO;void main(){vec3 V=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,V)>0.)n=-n;vec3 a;
       if(vQ.z>1.5)a=mix(vec3(.55,.42,.05),vec3(.80,.62,.10),smoothstep(.1,.25,vW.y));
       else{a=mix(vec3(.96,.86,.78),vec3(.90,.36,.42),smoothstep(.35,1.,vQ.y)*.85);a=mix(vec3(.95,.82,.46),a,smoothstep(0.,.28,vQ.y));a*=1.-.10*smoothstep(.12,.0,abs(fract(vQ.x*4.)-.5))*vQ.y;}
       vec3 amb=horizon()*.62+zenith()*1.35;float sun=max(dot(n,uSun),0.),thru=pow(max(dot(V,uSun),0.),2.)*.75;
       vec3 c=a*(amb+vec3(1.35,.86,.50)*(sun*.55+thru*.70)*smoothstep(.3,1.,uDawn));if(vQ.z<1.5)c*=mix(.34,1.,smoothstep(.05,.75,vQ.y))*(.80+.20*smoothstep(1.,.3,abs(vQ.x)));
       c=air(c,vW);gl_FragColor=vec4(c,1.);${OUT}}`,
    })
    fl.name = "flowers"
  }

  // ---- camera: [screens, position, target]
  let vw = 1
  let vh = 1
  let port = false
  let q = 1
  let path = []
  function layout() {
    vw = innerWidth
    vh = canvas.parentElement.clientHeight || innerHeight
    port = vw / vh < 0.82
    renderer.setPixelRatio(Math.min(devicePixelRatio, port ? 2 : 1.6) * q)
    renderer.setSize(vw, vh, false)
    cam.aspect = vw / vh
    cam.fov = port ? 58 : mix(50, 42, clamp((vw / vh - 1.2) / 0.5))
    cam.updateProjectionMatrix()
    const [fx, fz] = FIRST
    const high = port ? 34 : 25.5
    const down = port ? 5 : 0
    const shift = port ? 0 : 5.6 // the pond sits right of the words in the two views from above
    const V = (...a) => new THREE.Vector3(...a)
    path = [
      [0, V(port ? 0.1 : -0.35, 0.36, 1.35), V(port ? 0.35 : 0.0, 0.42, -6)],
      [1.85, V(port ? 0.3 : 0.05, 0.42, 0.5), V(port ? 0.5 : 0.1, 0.1, -3.2)],
      [3.75, V(-0.9, 0.46, 0.1), V(port ? 0.4 : 0.15, 0.06, fz)],
      [5.55, V(1.5, 0.62, 0.35), V(port ? fx : 0.15, 0, fz - 0.1)],
      [7.3, V(fx - shift, high, fz + 1.2 + down), V(fx - shift, 0, fz + 0.6 + down)],
      [8.0, V(fx - shift, high * 0.97, fz + 1.2 + down), V(fx - shift, 0, fz + 0.6 + down)],
      [9.55, V(-1.0, 0.8, 1.3), V(port ? 0.4 : -0.2, 0.05, -2.2)],
      [11.4, V(1.3, 0.95, 3.0), V(port ? 0.4 : -0.1, 0.05, -2.4)],
      [13.4, V(0.6, 1.9, 7.2), V(0.1, 0.0, -1.2)],
      [13.9, V(0.6, 1.3, 7.0), V(0.1, 0.1, -1.6)],
      [14.35, V(0.5, -0.5, 7.6), V(0.4, -1.2, 0)],
      [15.1, V(port ? 2.7 : 0.0, port ? -2.0 : -2.3, port ? 9.0 : 8.7), V(port ? 2.75 : 0.2, port ? -2.9 : -1.75, 0)],
      [16.3, V(port ? 2.8 : 0.35, -2.85, port ? 8.7 : 8.2), V(port ? 2.8 : 0.35, port ? -3.2 : -1.7, 0)],
      [16.85, V(0.5, -0.5, 7.6), V(0.3, 0.5, -1)],
      [17.4, V(0.2, 1.1, 7.6), V(0.1, 0.4, -2)],
      [19.1, V(-shift, high, 0.9 + down), V(-shift, 0, 0.3 + down)],
      [20.0, V(-shift, high * 0.97, 0.9 + down), V(-shift, 0, 0.3 + down)],
      [21.7, V(port ? 0.5 : 0.25, 0.62, 8.2), V(port ? -0.75 : 0.1, 0.6, 0)],
      [22.2, V(port ? 0.5 : 0.25, 0.47, 7.75), V(port ? -0.75 : 0.1, 0.6, 0)],
    ]
  }
  const pA = new THREE.Vector3()
  const lA = new THREE.Vector3()
  function camera(s) {
    let i = 0
    while (i < path.length - 2 && path[i + 1][0] <= s) i++
    const a = path[i]
    const b = path[i + 1]
    const f = clamp((s - a[0]) / (b[0] - a[0]))
    const e = f * f * (3 - 2 * f)
    pA.lerpVectors(a[1], b[1], e)
    // high moves grow like everything here does: late
    const hi = Math.max(a[1].y, b[1].y)
    if (hi > 12 && Math.min(a[1].y, b[1].y) < 12) {
      const up = a[1].y < b[1].y
      const lo = up ? a[1].y : b[1].y
      const k = up ? e : 1 - e
      pA.y = lo * Math.pow(hi / lo, k)
    }
    lA.lerpVectors(a[2], b[2], e)
  }

  // ---- pointer makes rings on the water
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, last: new THREE.Vector3(99, 0, 99), t: 0 }
  let ring = 0
  const ray = new THREE.Raycaster()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const hit = new THREE.Vector3()
  const drop = (x, z, t = U.uTime.value) => U.uRip.value[ring++ % 10].set(x, z, t)
  const move = (e) => {
    ptr.x = (e.clientX / innerWidth) * 2 - 1
    ptr.y = (e.clientY / innerHeight) * 2 - 1
    if (calm || U.uUnder.value > 0.5) return
    ray.setFromCamera({ x: ptr.x, y: -ptr.y }, cam)
    if (!ray.ray.intersectPlane(plane, hit) || hit.length() > R) return
    const gap = Math.max(0.22, cam.position.distanceTo(hit) * 0.12)
    if (hit.distanceTo(ptr.last) > gap && U.uTime.value - ptr.t > 0.11) {
      ptr.last.copy(hit)
      ptr.t = U.uTime.value
      drop(hit.x, hit.z)
    }
  }
  addEventListener("pointermove", move, { passive: true })
  addEventListener("pointerdown", move, { passive: true })

  // ---- frame
  let sEase = null
  let nextDrop = 1.2
  function frame(dt, s) {
    sEase = sEase === null || calm ? s : damp(sEase, s, 5.5, dt)
    const { day } = at(sEase)
    const dive = smooth(14.1, 15.2, sEase) * (1 - smooth(16.35, 16.9, sEase))
    U.uTime.value += calm ? 0 : dt
    const t = U.uTime.value
    U.uN.value = FULL * Math.pow(2, day - 30)
    U.uDawn.value = day < 14 ? mix(0, 0.22, (day - 1) / 13) : day < 24 ? mix(0.22, 0.42, (day - 14) / 10) : day < 29 ? mix(0.42, 0.8, (day - 24) / 5) : mix(0.8, 1, day - 29)
    const el = mix(-0.1, 0.115, smooth(0.35, 1, U.uDawn.value))
    U.uSun.value.set(-0.24, el, -1).normalize()
    U.uFlow.value = smooth(14.9, 16.0, sEase)
    U.uBloom.value = smooth(28.6, 30, day)
    camera(sEase)
    const k = calm ? 0 : 1
    ptr.sx = damp(ptr.sx, ptr.x, 2, dt)
    ptr.sy = damp(ptr.sy, ptr.y, 2, dt)
    cam.position.copy(pA)
    const far = Math.min(1, Math.abs(pA.y))
    cam.position.x += ptr.sx * 0.08 * k * (0.5 + far)
    cam.position.y += (-ptr.sy * 0.03 + Math.sin(t * 0.5) * 0.006) * k
    // never let the near plane sit exactly in the surface
    if (Math.abs(cam.position.y) < 0.035) cam.position.y = cam.position.y < 0 ? -0.035 : 0.035
    cam.lookAt(lA)
    U.uUnder.value = cam.position.y < 0 ? 1 : 0
    under.visible = U.uUnder.value > 0.5
    scene.children.forEach((o) => {
      if (o.material && (o.name === "stems" || o.name === "reeds" || o.name === "flowers")) o.visible = o.name === "stems" ? sEase > 12.6 && sEase < 17.2 : o.name === "reeds" ? !under.visible : sEase > 17.2
    })
    // now and then the first leaf makes a ring
    if (!calm && t > nextDrop && cam.position.y > 0) {
      drop(FIRST[0], FIRST[1])
      nextDrop = t + 4.5
    }
    onFrame({ s: sEase, day, dive, port })
    renderer.render(scene, cam)
  }

  let raf = 0
  let then = 0
  let slow = 0
  let count = 0
  function loop(now) {
    const raw = now - then
    then = now
    if (raw < 200) {
      slow += raw
      if (++count === 60) {
        if (slow / 60 > 21 && q > 0.55) {
          q *= 0.85
          layout()
        }
        slow = count = 0
      }
    }
    frame(Math.min(0.05, raw / 1000), screens())
    raf = requestAnimationFrame(loop)
  }
  layout()
  addEventListener("resize", layout)
  return {
    frame,
    layout,
    cam,
    U,
    info: renderer.info,
    reset: () => (sEase = null),
    run() {
      then = performance.now()
      raf = requestAnimationFrame(loop)
    },
    stop() {
      cancelAnimationFrame(raf)
      removeEventListener("resize", layout)
      removeEventListener("pointermove", move)
      removeEventListener("pointerdown", move)
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      renderer.dispose()
    },
  }
}
// small hash used for clumps and petals
function h(n) {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453
  return x - Math.floor(x)
}
