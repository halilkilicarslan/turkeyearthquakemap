// The map surface and its hazard colours.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { BOUNDS, HEIGHT_SCALE, latToZ, lonToX } from '../geo.js';
import { colorImage, maskImage } from '../data.js';
import { baseHeight } from './height.js';
import { WAVE_GLSL, createTexture, scene, uniforms } from './scene.js';

const segmentsX = isPhone ? 520 : 900;

const segmentsZ = isPhone ? 190 : 329;

const mapGeometry = new THREE.PlaneGeometry(1, 1, segmentsX, segmentsZ);

const mapPositions = mapGeometry.attributes.position;

const mapUvs = mapGeometry.attributes.uv;

for (let i = 0; i < mapPositions.count; i++) {
  const u = mapUvs.getX(i),
    v = 1 - mapUvs.getY(i),
    lon = BOUNDS.west + u * 20,
    lat = BOUNDS.north - v * 7.3,
    height = baseHeight(lon, lat);
  mapPositions.setXYZ(
    i,
    lonToX(lon),
    height < 0 ? Math.max(height, -2600) * HEIGHT_SCALE * 0.35 : height * HEIGHT_SCALE,
    latToZ(lat),
  );
  mapUvs.setXY(i, u, v);
}

mapGeometry.computeBoundingSphere();

export const mapMaterial = new THREE.ShaderMaterial({
  uniforms: { ...uniforms, uD: { value: createTexture(colorImage) }, uM: { value: createTexture(maskImage) } },
  transparent: true,
  side: THREE.DoubleSide,
  vertexShader: `${WAVE_GLSL}uniform float uBy; varying vec2 vU,vP;varying float vH,vW,vD;
 void main(){vU=uv;vec3 p=position;vP=p.xz;vH=p.y/${HEIGHT_SCALE};vW=wave(p.xz);p.y+=vW*.05*uBy;vec4 q=modelViewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,
  fragmentShader: `${isPhone ? '' : WAVE_GLSL}uniform sampler2D uD,uM;uniform float uU,uHazard,uCloseness,uFade,uW;\n #ifdef PATCH\n uniform vec4 uPatch;uniform sampler2D uBase;\n #else\n uniform vec4 uHoles[8];\n #endif\n varying vec2 vU,vP;varying float vH,vW,vD;
 float ciz(float h,float a){float f=abs(fract(h/a-.5)-.5)/fwidth(h/a);return 1.-min(f,1.);}
 float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
 void main(){float w=${isPhone ? 'vW' : 'wave(vP)'};
  #ifdef PATCH
  vec2 pu=(vU-uPatch.xy)*uPatch.zw,pe=min(pu,1.-pu);vec3 k=texture2D(uD,pu).rgb,m=texture2D(uM,vU).rgb;float kara=smoothstep(1.,6.,vH)*(1.-smoothstep(.07,.14,k.b-k.r)),tk=1.-smoothstep(.35,.65,m.g-m.b);
  /* neighbouring countries: colour of the coarse map, relief of the patch, no visible edge */
  k=mix(k,texture2D(uBase,vU).rgb*mix(1.,clamp(dot(k,vec3(.3,.5,.2))/.45,.55,1.45),smoothstep(0.,.16,min(pe.x,pe.y))),(1.-tk)*kara);
  #else
  for(int i=0;i<8;i++)if(vU.x>uHoles[i].x&&vU.x<uHoles[i].z&&vU.y>uHoles[i].y&&vU.y<uHoles[i].w)discard;
  vec3 k=texture2D(uD,vU).rgb,m=texture2D(uM,vU).rgb;float kara=smoothstep(.42,.58,m.g),tk=smoothstep(.4,.6,m.b);
  #endif

  
  #ifdef PATCH
  {vec2 q=vP*620.;float n=gr(q)*.5+gr(q*2.3+7.)*.3+gr(q*5.1+19.)*.2;k*=mix(1.,.86+n*.28,smoothstep(.006,.0012,fwidth(vP.x))*kara);}
  #else
  if(uCloseness>.01){vec2 q=vU*vec2(3100.,1130.);float n=gr(q)*.45+gr(q*2.17+7.)*.33+gr(q*4.7+19.)*.22;k*=mix(1.,.68+n*.66,uCloseness*kara);}
  #endif

  float l=dot(k,vec3(.3,.5,.2)),a=smoothstep(.40,.84,m.r);
  vec3 kir=mix(vec3(.92,.36,.17),vec3(.66,.035,.03),smoothstep(.35,.95,a))*(.10+l*1.9);
  k=mix(k,kir,a*.88*uHazard*tk*kara);
  k*=mix(.0,1.,uFade);
  ${isPhone ? '' : 'vec2 gd=vec2(dFdx(w),dFdy(w))/max(fwidth(vP.x)+fwidth(vP.y),1e-5);k*=1.+clamp((gd.x*.8-gd.y)*.055,-.5,.7);'}
  k=k*(1.-clamp(-w*.34,0.,.45))+max(w,0.)*vec3(1.,.44,.14)*(.24+l*1.25)*.72;
  k=mix(k,vec3(.02,.045,.065)*uFade,smoothstep(uW*95.,uW*250.,vD)*.55);
  vec2 q=min(vU,1.-vU);float ken=smoothstep(.0,.07,q.x)*smoothstep(.0,.11,q.y);
  float kon=ciz(vH,250.)*kara*(.2+.8*tk),kiyi=1.-smoothstep(0.,1.5,abs(m.g-.5)/fwidth(m.g)),sn=1.-smoothstep(0.,1.4,abs(m.b-.5)/max(fwidth(m.b),1e-4));
  float ga=clamp(kon*.26+kiyi*.5+sn*.5+.13*kara*tk+abs(w)*.6,0.,1.);
  vec3 ge=vec3(.95,.80,.68)*(kon*.30+kiyi*.5+sn*.55)+k*.22*kara*tk+max(w,0.)*vec3(1.,.42,.2)*.9;
  float u=smoothstep(0.,.75,uU);
  gl_FragColor=vec4(mix(k*ken,ge/max(ga,.05),u),mix(1.,ga*ken,u));}`,
});

const mapMesh = new THREE.Mesh(mapGeometry, mapMaterial);

mapMesh.renderOrder = 1;

scene.add(mapMesh);
