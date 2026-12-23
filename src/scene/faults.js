// Active faults.
import * as THREE from 'three';
import { LAT_SCALE, LON_SCALE, densify, distanceKm, latToZ, lonToX } from '../geo.js';
import { faults } from '../data.js';
import { groundY } from './height.js';
import { NOISE_GLSL, floatAttribute, scene, uniforms } from './scene.js';
import { settledGeometries } from './patches.js';

/* Width follows the slip rate, arrows follow the slip direction */
export const faultPoints = [];

export const faultUniforms = { ...uniforms, uF: { value: -1 }, uKis: { value: 1 } };

{
  const V = [],
    Nn = [],
    A = [],
    K = [],
    I = [],
    TUR = { 'sağ yanal': 1, 'sol yanal': -1, normal: 2, ters: 3 };
  let n = 0;
  faults.forEach((f, id) => {
    const p = densify(f.p),
      L = [0];
    for (let i = 1; i < p.length; i++) L.push(L[i - 1] + distanceKm(p[i - 1], p[i]));
    f.uz = L.at(-1);
    const t = TUR[f.t] || 0,
      s0 = (id * 37) % 200;
    p.forEach((a, i) => {
      const q = p[Math.max(0, i - 3)],
        w = p[Math.min(p.length - 1, i + 3)],
        dx = (w[0] - q[0]) * LON_SCALE,
        dz = -(w[1] - q[1]) * LAT_SCALE,
        l = Math.hypot(dx, dz) || 1;
      if (i % 2 === 0) faultPoints.push([a[0], a[1], id]);
      for (const y of [-1, 1]) {
        V.push(lonToX(a[0]), groundY(...a) + 0.014, latToZ(a[1]));
        Nn.push(-dz / l, dx / l);
        A.push(L[i] + s0, f.v || 0.4, t, id);
        K.push(y, Math.min(L[i], L.at(-1) - L[i]));
      }
      if (i) I.push(n + 2 * i - 2, n + 2 * i - 1, n + 2 * i, n + 2 * i - 1, n + 2 * i + 1, n + 2 * i);
    });
    n += p.length * 2;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', floatAttribute(V, 3));
  g.setAttribute('aN', floatAttribute(Nn, 2));
  g.setAttribute('aA', floatAttribute(A, 4));
  g.setAttribute('aK', floatAttribute(K, 2));
  g.setIndex(I);
  settledGeometries.push([g, 0.0016]);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: faultUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec2 aN,aK;attribute vec4 aA;uniform float uW,uF;varying vec4 vA;varying vec2 vK;varying float vG;void main(){vA=aA;vK=aK;vG=.32+.68*sqrt(clamp(aA.y/22.,0.,1.));vec3 p=position;p.xz+=aN*aK.x*uW*2.6*(.55+.45*vG);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float uW,uU,uZ,uAc,uYak,uF,uKis;varying vec4 vA;varying vec2 vK;varying float vG;${NOISE_GLSL}
  void main(){float w=uW*100.,s=vA.x/w,y=vK.x,b=abs(y),uc=smoothstep(0.,w*1.6,vK.y),sec=step(abs(vA.w-uF),.5);
   float yy=y+(fb(vec2(s*1.1,vA.w))-.5)*.20,c0=abs(yy),kal=(.012+.088*vG*vG)*(.55+.9*fb(vec2(s*2.7,vA.w+3.)))*(.35+.65*uc);
   float c=1.-smoothstep(kal,kal+.055,c0),h=exp(-c0*c0*40.)*(.04+.36*vG*vG);
   float f=fract((vA.x-uZ*(5.+vA.y*1.8))/(w*26.)),n=smoothstep(.72,1.,f)*(.3+.7*vG);
   vec3 k=mix(vec3(.82,.33,.13),vec3(1.,.50,.18),vG);k=mix(k,vec3(.70,.93,1.),sec);
   vec3 r=k*c*(.62+n*.9+sec*.6)+vec3(1.,.27,.07)*h*(.55+n)+vec3(.62,.89,.96)*sec*h*1.4;float a=clamp(c*.80+h*.5,0.,1.);
   /* oklar: yanal atımda iki yaka ters yöne, normal fayda dışa, ters fayda içe */
   float gor=clamp(smoothstep(.10,.34,uYak)*step(.25,vA.y)+smoothstep(12.,17.,vA.y)*.85,0.,1.)*smoothstep(0.,w*3.,vK.y),ok=0.;
   if(gor>.01&&vA.z!=0.){float P=8.5,yn=vA.z<1.5?-sign(y)*vA.z:0.,u,v;
    if(yn!=0.){float q=s-yn*uZ*.38;u=(fract(q/P)-.5)*P*yn;v=(b-.60)*3.;}
    else{float q=s;v=(fract(q/P)-.5)*P*.8;float d=vA.z<2.5?1.:-1.;u=((b-.60)*4.6-d*(fract(uZ*.35)-.5)*.5)*d;}
    float go=smoothstep(-1.30,-1.18,u)*(1.-smoothstep(.10,.20,u))*(1.-smoothstep(.07,.15,abs(v))),ba=smoothstep(.0,.1,u)*(1.-smoothstep(-.06,.06,abs(v)-(1.05-u)*.46));ok=max(go,ba)*gor;}
   r+=vec3(1.,.86,.66)*ok*.95;a=max(a,ok*.95);float al=uAc*mix(1.,.8,uU)*uKis*mix(mix(.34,1.,smoothstep(.45,.85,vG)),mix(.72,1.,vG),smoothstep(0.,.4,uYak));al=max(al,sec*uAc);gl_FragColor=vec4(r*al,a*al);}`,
    }),
  );
  m.renderOrder = 3;
  m.frustumCulled = false;
  scene.add(m);
}
