// Active faults.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { LAT_SCALE, LON_SCALE, distanceKm, latToZ, lonToX, smoothLine } from '../geo.js';
import { faults } from '../data.js';
import { groundY } from './height.js';
import { NOISE_GLSL, floatAttribute, scene, uniforms } from './scene.js';
import { settledGeometries } from './patches.js';

/* Width follows the slip rate, arrows follow the slip direction */

const STEP = isPhone ? 1.2 : 0.6; // km between two points, close enough to follow the detailed ground

const WINDOW = Math.round(5 / STEP); // the direction of the line is taken over this many points

const FAR_EVERY = 5; // from far away every fifth point is enough

const PICK_EVERY = Math.round(4 / STEP);

export const faultPoints = [];

const faultMeshes = [];

/** From far away a simpler mesh is enough, and no mountain is large enough to cover a fault. */
export function updateFaults() {
  const showFar = uniforms.uCloseness.value < 0.12;
  for (const { mesh, isFar } of faultMeshes) mesh.visible = isFar === showFar;
}

export const faultUniforms = { ...uniforms, uF: { value: -1 }, uDimming: { value: 1 } };

/*
 * aA: distance along the line in km, slip rate in mm per year, type, number of the fault
 * aK: side of the line (-1 or 1), distance to the nearer end in km
 * vG: strength of the fault, from the slip rate
 */
const FAULT_VERTEX = `attribute vec2 aN,aK;attribute vec4 aA;uniform float uW;varying vec4 vA;varying vec2 vK,vN;varying float vG;
void main(){vA=aA;vK=aK;vN=aN;vG=.32+.68*sqrt(clamp(aA.y/22.,0.,1.));
 vec3 p=position;p.xz+=aN*aK.x*uW*2.6*(.55+.45*vG);
 vec4 q=modelViewMatrix*vec4(p,1.);q.xyz-=normalize(q.xyz)*(uW*1.1+.004);gl_Position=projectionMatrix*q;}`;

const FAULT_FRAGMENT = `uniform float uW,uU,uZ,uFade,uCloseness,uF,uDimming;varying vec4 vA;varying vec2 vK,vN;varying float vG;${NOISE_GLSL}
/* Noise along the line that keeps its place on the ground while the camera moves in: two sizes, blended. */
float along(float km,float size,float row){float l=log2(size),k=floor(l);return mix(gu(vec2(km/exp2(k),row)),gu(vec2(km/exp2(k+1.),row+5.)),l-k);}
void main(){
 float w=uW*100.,km=vA.x,s=km/w,y=vK.x,near=smoothstep(.25,.9,uCloseness),taper=smoothstep(0.,w*3.,vK.y),isSelected=step(abs(vA.w-uF),.5);
 float px=fwidth(y)*1.1,show=clamp(smoothstep(.18,.5,uCloseness)*smoothstep(.8,2.,vA.y)+smoothstep(12.,17.,vA.y)*.85,0.,1.)*taper;
 /* most of the ribbon is empty, leave early */
 if(abs(y)>.62&&show<.01)discard;
 float yy=y+(along(km,w*1.6,vA.w)-.5)*.17+(along(km,w*.45,vA.w+20.)-.5)*.05,c=abs(yy);
 float open=(.016+.062*vG*vG)*mix(1.55,1.,near)*(.35+1.3*along(km,w*2.2,vA.w+40.))*(.2+.8*taper);
 /* the furrow, its lit and its shaded wall */
 float furrow=1.-smoothstep(open*1.5,open*2.6+.05,c),wall=exp(-pow((c-open*2.2-.03)/(open*.8+.028),2.)),sunny=dot(vN,vec2(.866,.5))*sign(yy);
 /* the glow at the bottom */
 float core=1.-smoothstep(max(open*.55-px,0.),open*.55+px,c),halo=exp(-c*c*mix(12.,26.,near))*(.05+mix(.52,.32,near)*vG*vG);
 float pulse=fract((km-uZ*(5.+vA.y*1.8))/(w*34.));pulse=smoothstep(.55,1.,pulse)*(1.-smoothstep(.985,1.,pulse))*vG;
 float ember=.62+.5*along(km,w*1.1,vA.w+60.)+pulse*.9;
 vec3 hot=mix(mix(vec3(.93,.36,.12),vec3(1.,.55,.20),vG),vec3(1.,.90,.66),clamp(pulse*.9+(vG-.6)*.5*core,0.,1.));
 hot=mix(hot,vec3(.70,.93,1.),isSelected);
 vec3 color=hot*core*ember+mix(vec3(1.,.29,.07),vec3(.45,.80,.95),isSelected)*halo*(.6+pulse+isSelected);
 float cover=max(furrow*mix(.35,.86,near),core);
 color+=vec3(1.,.80,.56)*wall*max(sunny,0.)*.34*near*(1.-core);
 cover=max(cover,wall*max(-sunny,0.)*.6*near);
 /* short cracks that leave the main one at a flat angle */
 float side=s*.42+yy*1.5*(vA.z<0.?-1.:1.),row=floor(side),gate=step(.5,gu(vec2(row*3.7,vA.w)))*near*smoothstep(.45,.75,vG);
 float splay=(1.-smoothstep(.02,.02+fwidth(side)*1.4,abs(fract(side)-.5)))*smoothstep(open*1.5,open*2.5+.03,c)*(1.-smoothstep(.12,.34+.2*gu(vec2(row,3.)),c))*gate;
 cover=max(cover,splay*.62);color+=vec3(.95,.34,.10)*splay*.16;
 /* arrows: strike-slip moves the sides past each other, normal faults pull apart, reverse faults push together */
 float arrow=0.;
 if(show>.01&&vA.z!=0.){float P=19.,b=abs(y),d=vA.z<1.5?-sign(y)*vA.z:0.,u,v;
  if(d!=0.){float q=s-d*uZ*.3;u=(fract(q/P)-.5)*P*d;v=(b-.60)*3.4;}
  else{v=(fract(s/P)-.5)*P*.9;float e=vA.z<2.5?1.:-1.;u=((b-.60)*5.-e*(fract(uZ*.3)-.5)*.5)*e;}
  u/=1.7;v/=1.7;
  float shaft=smoothstep(-1.5,-1.1,u)*(1.-smoothstep(.10,.20,u))*(1.-smoothstep(.045,.11,abs(v)))*smoothstep(-1.5,.2,u),head=smoothstep(.0,.1,u)*(1.-smoothstep(-.06,.06,abs(v)-(1.-u)*.40));
  arrow=max(shaft,head)*show*.8;}
 color=mix(color,vec3(1.,.90,.74)*arrow,arrow);cover=max(cover,arrow);
 float strength=uFade*mix(1.,.8,uU)*uDimming*mix(mix(.36,1.,smoothstep(.45,.85,vG)),mix(.78,1.,vG),near);strength=max(strength,isSelected*uFade);
 #ifdef HIDDEN
 strength*=.22;cover*=.5;
 #endif
 gl_FragColor=vec4(color*strength,clamp(cover+halo*.35,0.,1.)*strength);}`;

{
  const positions = [],
    normals = [],
    attributes = [],
    edges = [],
    indices = [],
    farIndices = [],
    TYPES = { 'sağ yanal': 1, 'sol yanal': -1, normal: 2, ters: 3 };
  let vertexCount = 0;
  faults.forEach((fault, id) => {
    const line = smoothLine(fault.path, STEP),
      lengths = [0];
    for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1] + distanceKm(line[i - 1], line[i]));
    fault.length = lengths.at(-1);
    const type = TYPES[fault.type] || 0,
      offset = (id * 37) % 200;
    line.forEach((point, i) => {
      const before = line[Math.max(0, i - WINDOW)],
        after = line[Math.min(line.length - 1, i + WINDOW)],
        dx = (after[0] - before[0]) * LON_SCALE,
        dz = -(after[1] - before[1]) * LAT_SCALE,
        length = Math.hypot(dx, dz) || 1;
      if (i % PICK_EVERY === 0) faultPoints.push([point[0], point[1], id]);
      for (const side of [-1, 1]) {
        positions.push(lonToX(point[0]), groundY(...point) + 0.014, latToZ(point[1]));
        normals.push(-dz / length, dx / length);
        attributes.push(lengths[i] + offset, fault.slipRate || 0.4, type, id);
        edges.push(side, Math.min(lengths[i], lengths.at(-1) - lengths[i]));
      }
      const connect = (target, previous) => {
        const a = vertexCount + 2 * previous,
          b = vertexCount + 2 * i;
        target.push(a, a + 1, b, a + 1, b + 1, b);
      };
      if (i) connect(indices, i - 1);
      if (i && (i % FAR_EVERY === 0 || i === line.length - 1))
        connect(farIndices, Math.floor((i - 1) / FAR_EVERY) * FAR_EVERY);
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
  const farGeometry = new THREE.BufferGeometry();
  for (const name of Object.keys(geometry.attributes)) farGeometry.setAttribute(name, geometry.attributes[name]);
  farGeometry.setIndex(farIndices);
  /*
   * Drawn twice: normally in front of the mountains, and faintly where a mountain covers the line. The vertices move
   * a little towards the camera, otherwise the ground would swallow parts of the line.
   */
  for (const [shape, isFar, isHidden] of [
    [farGeometry, true, false],
    [geometry, false, true],
    [geometry, false, false],
  ]) {
    const material = new THREE.ShaderMaterial({
      defines: isHidden ? { HIDDEN: 1 } : {},
      uniforms: faultUniforms,
      transparent: true,
      depthWrite: false,
      depthFunc: isHidden ? THREE.GreaterDepth : THREE.LessEqualDepth,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: FAULT_VERTEX,
      fragmentShader: FAULT_FRAGMENT,
    });
    const mesh = new THREE.Mesh(shape, material);
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    faultMeshes.push({ mesh, isFar });
    scene.add(mesh);
  }
}
