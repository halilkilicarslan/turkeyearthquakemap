// Active faults.
import * as THREE from 'three';
import { LAT_SCALE, LON_SCALE, densify, distanceKm, latToZ, lonToX } from '../geo.js';
import { faults } from '../data.js';
import { groundY } from './height.js';
import { NOISE_GLSL, floatAttribute, scene, uniforms } from './scene.js';
import { settledGeometries } from './patches.js';

/* Width follows the slip rate, arrows follow the slip direction */
export const faultPoints = [];

export const faultUniforms = { ...uniforms, uF: { value: -1 }, uDimming: { value: 1 } };

{
  const positions = [],
    normals = [],
    attributes = [],
    edges = [],
    indices = [],
    TYPES = { 'sağ yanal': 1, 'sol yanal': -1, normal: 2, ters: 3 };
  let vertexCount = 0;
  faults.forEach((fault, id) => {
    const line = densify(fault.path),
      lengths = [0];
    for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1] + distanceKm(line[i - 1], line[i]));
    fault.length = lengths.at(-1);
    const type = TYPES[fault.type] || 0,
      offset = (id * 37) % 200;
    line.forEach((point, i) => {
      const before = line[Math.max(0, i - 3)],
        after = line[Math.min(line.length - 1, i + 3)],
        dx = (after[0] - before[0]) * LON_SCALE,
        dz = -(after[1] - before[1]) * LAT_SCALE,
        length = Math.hypot(dx, dz) || 1;
      if (i % 2 === 0) faultPoints.push([point[0], point[1], id]);
      for (const side of [-1, 1]) {
        positions.push(lonToX(point[0]), groundY(...point) + 0.014, latToZ(point[1]));
        normals.push(-dz / length, dx / length);
        attributes.push(lengths[i] + offset, fault.slipRate || 0.4, type, id);
        edges.push(side, Math.min(lengths[i], lengths.at(-1) - lengths[i]));
      }
      if (i)
        indices.push(
          vertexCount + 2 * i - 2,
          vertexCount + 2 * i - 1,
          vertexCount + 2 * i,
          vertexCount + 2 * i - 1,
          vertexCount + 2 * i + 1,
          vertexCount + 2 * i,
        );
    });
    vertexCount += line.length * 2;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', floatAttribute(positions, 3));
  geometry.setAttribute('aN', floatAttribute(normals, 2));
  geometry.setAttribute('aA', floatAttribute(attributes, 4));
  geometry.setAttribute('aK', floatAttribute(edges, 2));
  geometry.setIndex(indices);
  settledGeometries.push([geometry, 0.0016]);
  const mesh = new THREE.Mesh(
    geometry,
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
      fragmentShader: `uniform float uW,uU,uZ,uFade,uCloseness,uF,uDimming;varying vec4 vA;varying vec2 vK;varying float vG;${NOISE_GLSL}
  void main(){float w=uW*100.,s=vA.x/w,y=vK.x,b=abs(y),uc=smoothstep(0.,w*1.6,vK.y),sec=step(abs(vA.w-uF),.5);
   float yy=y+(fb(vec2(s*1.1,vA.w))-.5)*.20,c0=abs(yy),kal=(.012+.088*vG*vG)*(.55+.9*fb(vec2(s*2.7,vA.w+3.)))*(.35+.65*uc);
   float c=1.-smoothstep(kal,kal+.055,c0),h=exp(-c0*c0*40.)*(.04+.36*vG*vG);
   float f=fract((vA.x-uZ*(5.+vA.y*1.8))/(w*26.)),n=smoothstep(.72,1.,f)*(.3+.7*vG);
   vec3 k=mix(vec3(.82,.33,.13),vec3(1.,.50,.18),vG);k=mix(k,vec3(.70,.93,1.),sec);
   vec3 r=k*c*(.62+n*.9+sec*.6)+vec3(1.,.27,.07)*h*(.55+n)+vec3(.62,.89,.96)*sec*h*1.4;float a=clamp(c*.80+h*.5,0.,1.);
   /* oklar: yanal atımda iki yaka ters yöne, normal fayda dışa, ters fayda içe */
   float gor=clamp(smoothstep(.10,.34,uCloseness)*step(.25,vA.y)+smoothstep(12.,17.,vA.y)*.85,0.,1.)*smoothstep(0.,w*3.,vK.y),ok=0.;
   if(gor>.01&&vA.z!=0.){float P=8.5,yn=vA.z<1.5?-sign(y)*vA.z:0.,u,v;
    if(yn!=0.){float q=s-yn*uZ*.38;u=(fract(q/P)-.5)*P*yn;v=(b-.60)*3.;}
    else{float q=s;v=(fract(q/P)-.5)*P*.8;float d=vA.z<2.5?1.:-1.;u=((b-.60)*4.6-d*(fract(uZ*.35)-.5)*.5)*d;}
    float go=smoothstep(-1.30,-1.18,u)*(1.-smoothstep(.10,.20,u))*(1.-smoothstep(.07,.15,abs(v))),ba=smoothstep(.0,.1,u)*(1.-smoothstep(-.06,.06,abs(v)-(1.05-u)*.46));ok=max(go,ba)*gor;}
   r+=vec3(1.,.86,.66)*ok*.95;a=max(a,ok*.95);float al=uFade*mix(1.,.8,uU)*uDimming*mix(mix(.34,1.,smoothstep(.45,.85,vG)),mix(.72,1.,vG),smoothstep(0.,.4,uCloseness));al=max(al,sec*uFade);gl_FragColor=vec4(r*al,a*al);}`,
    }),
  );
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  scene.add(mesh);
}
