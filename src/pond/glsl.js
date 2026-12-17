// Shared shader code. The sky is one function: the dome draws it and the
// water reflects it, so the hills and the sun are mirrored for free.
export const NOISE = `
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`
export const SKY = `
uniform float uDawn,uTime;uniform vec3 uSun;
vec3 m3(vec3 a,vec3 b,vec3 c,float t){return t<.5?mix(a,b,smoothstep(0.,1.,t*2.)):mix(b,c,smoothstep(0.,1.,t*2.-1.));}
vec3 zenith(){return m3(vec3(.005,.020,.036),vec3(.020,.066,.100),vec3(.075,.160,.205),uDawn);}
vec3 horizon(){return m3(vec3(.032,.090,.108),vec3(.185,.122,.104),vec3(.520,.235,.085),uDawn);}
float ridge(float a,float f,float s){return n1(a*f+s)*.62+n1(a*f*2.7+s*3.)*.26+n1(a*f*7.+s)*.12;}
vec3 sky(vec3 d,float soft){
 float el=max(d.y,0.),az=atan(d.x,-d.z);
 float toSun=max(dot(d,uSun),0.);
 vec3 hz=mix(horizon()*.62,horizon(),smoothstep(-.4,1.,dot(normalize(d.xz+1e-5),normalize(uSun.xz))));
 vec3 c=mix(hz,zenith(),pow(clamp(el*1.55,0.,1.),.62));
 c+=vec3(1.,.50,.18)*pow(toSun,9.)*.26*uDawn+vec3(1.,.66,.30)*pow(toSun,110.)*.55*smoothstep(.35,1.,uDawn);
 c+=vec3(1.,.90,.68)*smoothstep(.99940,.99955,toSun)*3.*smoothstep(.55,.9,uDawn);
 // a few stars before dawn
 if(soft<.5){vec2 g=vec2(az*60.,d.y*70.);vec2 id=floor(g);float s=h2(id);vec2 q=fract(g)-.5-(vec2(h2(id+7.),h2(id+3.))-.5)*.6;c+=vec3(.75,.85,.9)*step(.965,s)*smoothstep(.07,.0,length(q))*(1.-smoothstep(.12,.42,uDawn))*smoothstep(.16,.5,d.y)*.8;}
 // three ridges in the mist, the far one almost gone
 float blur=.004+soft*.02;
 vec3 dark=mix(vec3(.004,.016,.018),vec3(.060,.085,.065),uDawn);
 float r3=.050+.085*ridge(az,1.7,4.);c=mix(c,mix(dark,hz,.80),smoothstep(r3+blur,r3-blur,d.y));
 float r2=.030+.062*ridge(az,2.9,11.);c=mix(c,mix(dark,hz,.58),smoothstep(r2+blur,r2-blur,d.y));
 float r1=.016+.040*ridge(az,6.5,23.)+.010*n1(az*70.);c=mix(c,mix(dark,hz,.34),smoothstep(r1+blur,r1-blur,d.y));
 c=mix(c,hz,.58*exp(-max(d.y,0.)*34.));
 return c;}
`
export const OUT = `
gl_FragColor.rgb=gl_FragColor.rgb*(2.51*gl_FragColor.rgb+.03)/(gl_FragColor.rgb*(2.43*gl_FragColor.rgb+.59)+.14)*1.08;
gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));
gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*gl_FragColor.rgb*(3.-2.*gl_FragColor.rgb),.28);
gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
`
// Under water everything fades into green light that comes from above.
export const DEEP = `
uniform float uUnder;
vec3 deep(vec3 d){float u=d.y*.5+.5;return mix(vec3(.003,.018,.018),mix(vec3(.030,.140,.120),vec3(.12,.30,.20),uDawn),pow(u,2.1));}
vec3 murk(vec3 c,vec3 w){vec3 v=w-cameraPosition;float l=length(v);return mix(c,deep(v/l),1.-exp(-l*.072));}
vec3 mist(vec3 c,vec3 w){vec3 v=w-cameraPosition;float l=length(v);vec3 d=v/l;float a=length(v.xz)*smoothstep(1.,.75,abs(d.y));vec3 hz=mix(horizon()*.62,horizon(),smoothstep(-.4,1.,dot(normalize(d.xz+1e-5),normalize(uSun.xz))));return mix(c,hz,(1.-exp(-a*.030))*.84);}
vec3 air(vec3 c,vec3 w){return uUnder>.5?murk(c,w):mist(c,w);}
`
