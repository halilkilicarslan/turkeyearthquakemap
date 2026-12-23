// Earthquake ruptures: a ribbon on the ground and a curtain below it.
import * as THREE from 'three';
import {
  DEPTH_SCALE,
  LAT_SCALE,
  LON_SCALE,
  MAX_SOURCES,
  RUPTURE_SPEED,
  densify,
  distanceKm,
  latToZ,
  lonToX,
  nearestPoint,
} from '../geo.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { ruptures } from '../data.js';
import { PATCHES, groundY } from './height.js';
import { NOISE_GLSL, floatAttribute, scene, uniforms } from './scene.js';
import { settleOnGround, settledGeometries } from './patches.js';

const RIBBON_VERTEX = `attribute vec2 aN;attribute float aS,aY;uniform float uW;varying float vS,vY;void main(){vS=aS;vY=aY;vec3 p=position;p.xz+=aN*aY*uW;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;

const RIBBON_FRAGMENT = `uniform float uE,uOf,uSec,uU,uZ,uW,uKor;varying float vS,vY;${NOISE_GLSL}void main(){float yas=uE-uOf-abs(vS)/${RUPTURE_SPEED}.;if(yas<0.)discard;
 float w=uW*100.,s=vS/w,sc=exp(-yas/10.),yy=vY+(fb(vec2(s*1.3,3.))-.5)*.34+(gu(vec2(s*6.5,9.))-.5)*.09,y=abs(yy);
 if(uKor>.5){float yk=abs(vY),f=abs(fract(s/2.3)-.5),t=(1.-smoothstep(.28,.36,f))*(1.-smoothstep(.30,.38,yk)),n=.8+.2*sin(s*1.6-uZ*1.5),h=exp(-yk*yk*5.)*(.26+.75*sc);
  vec3 c=mix(vec3(1.,.74,.42),vec3(1.,.95,.78),clamp(sc*1.2,0.,1.))*t*n*(1.+sc*.4)+vec3(1.,.27,.07)*h;float g=mix(.6,1.,uSec);gl_FragColor=vec4(c*g,clamp(t+h*.45,0.,1.)*g);return;}
 float en=(.075+.17*fb(vec2(s*1.9,21.)))*(1.+1.5*sc),ic=1.-smoothstep(en*.45,en*.75,y),ke=1.-smoothstep(en,en+.07,y);
 float ak=.72+.28*sin(s*2.6-uZ*1.7+fb(vec2(s*.8,uZ*.25))*6.),g=mix(.60,1.,uSec);
 /* ana çatlaktan ayrılan ince kollar */
 float kol=fract(s*.62+yy*1.15+fb(vec2(s*.5,40.))*.9),kl_=(1.-smoothstep(.0,.055*(1.-y*.8),abs(kol-.5)))*smoothstep(.86,.18,y)*step(.42,gu(vec2(floor(s*.62+yy*1.15+fb(vec2(s*.5,40.))*.9),7.)))*smoothstep(0.,7.,yas);
 float ha=exp(-y*y*7.)*(.20+.9*sc)+exp(-y*y*2.2)*.28*sc;
 vec3 koy=mix(vec3(.10,.018,.006),vec3(1.,.90,.66),clamp(sc*1.3-.1,0.,1.)),kor=mix(vec3(1.,.42,.10),vec3(1.,.86,.52),clamp(sc*1.2,0.,1.))*(ak+sc*.5);
 vec3 r=mix(kor*ke,koy,ic*.85)+vec3(1.,.36,.09)*kl_*(.55+.8*sc)*ak*(1.-ke)+vec3(1.,.24,.05)*ha*ak;
 gl_FragColor=vec4(r*g,clamp(max(ke,kl_*.75)+ha*.45,0.,1.)*g);}`;

const CURTAIN_VERTEX = `attribute float aS,aY;varying float vS,vY;void main(){vS=aS;vY=aY;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

const CURTAIN_FRAGMENT = `uniform float uE,uOf,uSec,uU,uZ;uniform vec2 uDer;varying float vS,vY;${NOISE_GLSL}float iz(float v,float a){float f=abs(fract(v/a-.5)-.5)/fwidth(v/a);return 1.-min(f,1.);}
 void main(){float r0=length(vec2(vS,(vY-mix(uDer.x,uDer.y,.61))*1.2)),yas=uE-uOf-r0/${RUPTURE_SPEED}.;if(yas<0.)discard;float s=exp(-yas/8.),d=fb(vec2(vS*.055+3.,vY*.16)),pa=smoothstep(.36,.72,d),al=(1.-smoothstep(uDer.y-5.,uDer.y,vY+d*3.-1.5))*(uDer.x>0.?smoothstep(uDer.x-1.5,uDer.x+1.5,vY+d*2.-1.):1.),cz=smoothstep(.55,.95,gu(vec2(vS*.05,vY*3.1)))*.16;
 float ha=exp(-pow((yas-1.2)/1.6,2.));vec3 k=mix(vec3(.50,.08,.03),vec3(1.,.55,.20),pa)+vec3(1.,.82,.5)*(s*.9+ha*.8)+cz;
 gl_FragColor=vec4(k,uU*al*(.20+.42*pa+.5*s+.4*ha+cz+iz(vY,6.)*.10)*mix(.5,1.,uSec));}`;

export function createRibbon(p) {
  const n = p.length,
    V = [],
    N = [],
    K = [],
    I = [];
  p.forEach((a, i) => {
    const q = p[Math.max(0, i - 2)],
      r = p[Math.min(n - 1, i + 2)],
      dx = (r[0] - q[0]) * LON_SCALE,
      dz = -(r[1] - q[1]) * LAT_SCALE,
      l = Math.hypot(dx, dz) || 1;
    for (const y of [-1, 1]) {
      V.push(lonToX(a[0]), groundY(...a) + 0.018, latToZ(a[1]));
      N.push(-dz / l, dx / l);
      K.push(y);
    }
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floatAttribute(V, 3));
  g.setAttribute('aN', floatAttribute(N, 2));
  g.setAttribute('aY', floatAttribute(K, 1));
  g.setIndex(I);
  return g;
}

export function createRupture(yol, bas, of = 0, sinir = 1e9, q = {}) {
  const alt = q.alt || 18,
    dal = q.dal || 0;
  const p0 = densify(yol);
  let [i0] = nearestPoint(p0, bas),
    s = [0];
  for (let i = 1; i < p0.length; i++) s.push(s[i - 1] + distanceKm(p0[i - 1], p0[i]));
  const bi = [...p0.keys()].filter((i) => Math.abs(s[i] - s[i0]) <= sinir),
    p = bi.map((i) => p0[i]),
    S = bi.map((i) => s[i] - s[i0]);
  const uni = {
      ...uniforms,
      uE: { value: -1 },
      uOf: { value: of },
      uSec: { value: 0 },
      uKor: { value: q.kor || 0 },
      uDer: { value: new THREE.Vector2(q.ust || 0, alt) },
    },
    gr = new THREE.Group(),
    g = createRibbon(p),
    h = new THREE.BufferGeometry(),
    PV = [],
    PA = [],
    PK = [];
  g.setAttribute(
    'aS',
    floatAttribute(
      S.flatMap((v) => [v, v]),
      1,
    ),
  );
  p.forEach((a, i) => {
    for (const d of [0, alt]) {
      PV.push(lonToX(a[0]), d ? -d * DEPTH_SCALE : groundY(...a), latToZ(a[1]) - (d * dal) / 100);
      PA.push(S[i]);
      PK.push(d);
    }
  });
  h.setAttribute('position', floatAttribute(PV, 3));
  h.setAttribute('aS', floatAttribute(PA, 1));
  h.setAttribute('aY', floatAttribute(PK, 1));
  h.setIndex(g.index.clone());
  h.userData.perde = 1;
  if (sinir > 1e8) settledGeometries.push([g, 0.002], [h, 0]);
  else
    settleOnGround(
      g,
      0.002,
      PATCHES.filter((q) => q.H),
    );
  const o = { uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const a = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        ...o,
        depthTest: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: RIBBON_VERTEX,
        fragmentShader: RIBBON_FRAGMENT,
      }),
    ),
    b = new THREE.Mesh(
      h,
      new THREE.ShaderMaterial({ ...o, vertexShader: CURTAIN_VERTEX, fragmentShader: CURTAIN_FRAGMENT }),
    );
  a.renderOrder = q.kor ? 7 : 5;
  b.renderOrder = 2;
  a.frustumCulled = b.frustumCulled = false;
  gr.add(a, b);
  scene.add(gr);
  return { gr, uni, p, S, of, perde: b, son: of + Math.max(...S.map(Math.abs)) / RUPTURE_SPEED };
}

for (const d of EARTHQUAKES) {
  const [ana, yan] = ruptures[d.k];
  d.g = [];
  let of = 0;
  if (yan) {
    const a = createRupture(yan, yan[0]);
    d.g.push(a);
    of = a.son;
  }
  d.g.unshift(createRupture(ana, d.bas, of, 1e9, d));
}

export function waveSources(gs) {
  const t = [];
  for (const g of gs)
    g.p.forEach((a, i) => t.push([lonToX(a[0]), latToZ(a[1]), g.of + Math.abs(g.S[i]) / RUPTURE_SPEED]));
  t.sort((a, b) => a[2] - b[2]);
  const n = Math.min(MAX_SOURCES, t.length);
  return Array.from({ length: n }, (_, i) => t[Math.round((i * (t.length - 1)) / Math.max(1, n - 1))]);
}
