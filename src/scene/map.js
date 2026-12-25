// The map surface and its hazard colours.
import * as THREE from 'three';
import { isPhone } from '../utils.js';
import { BOUNDS, HEIGHT_SCALE, latToZ, lonToX } from '../geo.js';
import { colorImage, maskImage } from '../data.js';
import { AREA, CELLS_PER_DEGREE, EXAGGERATION, SMALLEST } from '../displacement.js';
import { TILE_GRID, baseHeight } from './height.js';
import { WAVE_GLSL, createTexture, scene, uniforms } from './scene.js';
import { ARRIVAL_GLSL, INTENSITY_GLSL, intensityUniforms } from './intensity-shader.js';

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

/* One pixel per tile: 0 not loaded, else per side (west, east, north, south) 1 with and 2 without a loaded neighbour. */
export const tileCoverage = new THREE.DataTexture(
  new Uint8Array(TILE_GRID.columns * TILE_GRID.rows * 4),
  TILE_GRID.columns,
  TILE_GRID.rows,
);

tileCoverage.needsUpdate = true;

const float = (value) => value.toFixed(6);

const TILE_GLSL = `uniform sampler2D uCoverage;
 bool isCovered(vec2 u){vec2 n=vec2(${float(TILE_GRID.columns)},${float(TILE_GRID.rows)}),p=(u-vec2(${float((TILE_GRID.west - BOUNDS.west) / 20)},${float((BOUNDS.north - TILE_GRID.north) / 7.3)}))*vec2(${float(20 / TILE_GRID.width)},${float(7.3 / TILE_GRID.height)});
  if(p.x<0.||p.y<0.||p.x>=n.x||p.y>=n.y)return false;
  vec4 c=texture2D(uCoverage,(floor(p)+.5)/n)*255.;vec2 f=fract(p);if(c.x<.5)return false;
  vec4 o=step(1.5,c)*.004;return f.x>=o.x&&f.x<=1.-o.y&&f.y>=o.z&&f.y<=1.-o.w;}`;

/* Measured movement of the ground: east, north, up in metres and whether it was measured. */
const MOVEMENT_GLSL = `uniform sampler2D uMovement;uniform float uMove,uMoveShown;
 vec4 movement(vec2 u){vec2 p=(u*vec2(20.,7.3)-vec2(${float(AREA.west - BOUNDS.west)},${float(BOUNDS.north - AREA.north)}))/vec2(${float(AREA.east - AREA.west)},${float(AREA.north - AREA.south)});
  return p.x<0.||p.y<0.||p.x>1.||p.y>1.?vec4(0.):texture2D(uMovement,p);}
 `;

const CELL_GLSL = `vec2(${float(1 / CELLS_PER_DEGREE / 20)},${float(1 / CELLS_PER_DEGREE / 7.3)})`;

export const mapMaterial = new THREE.ShaderMaterial({
  uniforms: {
    ...uniforms,
    ...intensityUniforms,
    uD: { value: createTexture(colorImage) },
    uM: { value: createTexture(maskImage) },
    uCoverage: { value: tileCoverage },
  },
  transparent: true,
  side: THREE.DoubleSide,
  vertexShader: `${WAVE_GLSL}${ARRIVAL_GLSL}${MOVEMENT_GLSL}uniform float uBy; varying vec2 vU,vP;varying float vH,vW,vD,vArrival;
 #ifdef DETAIL
 attribute float aSkirt;varying float vS;
 #endif
 void main(){vU=uv;vec3 p=position;vP=p.xz;vH=p.y/${HEIGHT_SCALE};vW=wave(p.xz);vArrival=arrival(p.xz);p.y+=vW*.05*uBy;
 if(uMove>0.){vec3 m=movement(uv).xyz;p+=vec3(m.x,m.z,-m.y)*uMove*smoothstep(${float(SMALLEST / 2)},${float(SMALLEST)},length(m.xy));}
 #ifdef DETAIL
 vS=aSkirt;p.y-=aSkirt*.02;
 #endif
 vec4 q=modelViewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,
  fragmentShader: `${isPhone ? '' : WAVE_GLSL}${MOVEMENT_GLSL}uniform sampler2D uD,uM,uSatelliteBefore,uSatelliteAfter;uniform vec4 uSatelliteBox;uniform float uSatellite,uSplit;uniform float uU,uHazard,uCloseness,uFade,uW;
 #ifdef DETAIL
 uniform vec4 uPatch;uniform sampler2D uBase;uniform float uReveal;varying float vS;
 #else
 ${TILE_GLSL}
 #endif
 #ifdef TILE
 uniform vec4 uTileHoles[8];
 #define HOLES uTileHoles
 #else
 uniform vec4 uHoles[8];
 #define HOLES uHoles
 #endif
 varying vec2 vU,vP;varying float vH,vW,vD,vArrival;
 ${INTENSITY_GLSL}
 float contourLine(float h,float a){float f=abs(fract(h/a-.5)-.5)/max(fwidth(h/a),1e-6);return 1.-min(f,1.);}
 float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
 void main(){float w=${isPhone ? 'vW' : 'wave(vP)'};
  #ifndef PATCH
  for(int i=0;i<8;i++)if(vU.x>HOLES[i].x&&vU.x<HOLES[i].z&&vU.y>HOLES[i].y&&vU.y<HOLES[i].w)discard;
  #endif
  vec3 m=texture2D(uM,vU).rgb;float tk=1.-smoothstep(.35,.65,m.g-m.b);
  #ifdef DETAIL
  if(vS>.001&&uU>.02)discard;
  vec3 k=texture2D(uD,(vU-uPatch.xy)*uPatch.zw).rgb;float land=smoothstep(1.,6.,vH);
  k=mix(texture2D(uBase,vU).rgb,k,uReveal);
  #else
  if(isCovered(vU))discard;
  vec3 k=texture2D(uD,vU).rgb;float land=smoothstep(.42,.58,m.g);
  #endif
  /* lakes are water at any height */
  land*=1.-smoothstep(.07,.14,k.b-k.r);

  #ifdef DETAIL
  {vec2 q=vP*620.;float n=gr(q)*.5+gr(q*2.3+7.)*.3+gr(q*5.1+19.)*.2;k*=mix(1.,.86+n*.28,smoothstep(.006,.0012,fwidth(vP.x))*land);}
  #else
  if(uCloseness>.01){vec2 q=vU*vec2(3100.,1130.);float n=gr(q)*.45+gr(q*2.17+7.)*.33+gr(q*4.7+19.)*.22;k*=mix(1.,.68+n*.66,uCloseness*land);}
  #endif

  float l=dot(k,vec3(.3,.5,.2)),a=smoothstep(.40,.84,m.r);
  vec3 hazard=mix(vec3(.92,.36,.17),vec3(.66,.035,.03),smoothstep(.35,.95,a))*(.10+l*1.9);
  k=mix(k,hazard,a*.88*uHazard*tk*land);
  k=mix(k,shaken(k,vU,l,vArrival),land);
  /* satellite images: the older one left of the line. They fade into the map at their edges. */
  float satellite=0.;
  if(uSatellite>0.){
   vec2 s=(vU-uSatelliteBox.xy)*uSatelliteBox.zw,edge=smoothstep(0.,.05,min(s,1.-s));satellite=edge.x*edge.y*uSatellite;
   vec3 older=texture2D(uSatelliteBefore,s).rgb,newer=texture2D(uSatelliteAfter,s).rgb;
   k=mix(k,min(gl_FragCoord.x<uSplit?older:newer,.92),satellite);
  }
  k*=mix(.0,1.,uFade);
  ${isPhone ? '' : 'vec2 gd=vec2(dFdx(w),dFdy(w))/max(fwidth(vP.x)+fwidth(vP.y),1e-5);k*=1.+clamp((gd.x*.8-gd.y)*.055,-.5,.7);'}
  k=k*(1.-clamp(-w*.34,0.,.45))+max(w,0.)*vec3(1.,.44,.14)*(.24+l*1.25)*.72;
  if(uMoveShown>0.){
   vec4 mv=movement(vU);float far=length(mv.xy),seen=smoothstep(.4,.6,mv.a)*uMoveShown,now=min(1.,uMove*${float(1e5 / EXAGGERATION)});
   vec2 cell=${CELL_GLSL},line=abs(fract(vP*10.-.5)-.5)/max(fwidth(vP*10.),1e-5);
   k*=mix(1.,.62,uMoveShown);
   k=mix(k,mix(vec3(.10,.42,.62),vec3(.72,.97,1.),smoothstep(1.,5.,far))*(.22+l*2.1),smoothstep(${float(SMALLEST)},2.5,far)*.78*now*seen);
   k+=(1.-min(min(line.x,line.y),1.))*.26*seen;
   /* The fault shows itself where neighbouring cells moved apart. */
   float split=length(movement(vU+cell*vec2(.4,0.)).xy-movement(vU-cell*vec2(.4,0.)).xy)+length(movement(vU+cell*vec2(0.,.4)).xy-movement(vU-cell*vec2(0.,.4)).xy);
   k=mix(k,vec3(1.,.46,.14)*(.35+l*1.9),smoothstep(1.3,2.6,split)*.85*uMoveShown);
  }
  k=mix(k,vec3(.02,.045,.065)*uFade,smoothstep(uW*95.,uW*250.,vD)*.55);
  vec2 q=min(vU,1.-vU);float ken=smoothstep(.0,.07,q.x)*smoothstep(.0,.11,q.y);
  float contour=contourLine(vH,250.)*land*(.2+.8*tk),coast=1.-smoothstep(0.,1.5,abs(m.g-.5)/max(fwidth(m.g),1e-4)),border=1.-smoothstep(0.,1.4,abs(m.b-.5)/max(fwidth(m.b),1e-4));
  float ga=clamp(contour*.26+coast*.5+border*.5+.13*land*tk+abs(w)*.6,0.,1.);
  vec3 ge=vec3(.95,.80,.68)*(contour*.30+coast*.5+border*.55)+k*.22*land*tk+max(w,0.)*vec3(1.,.42,.2)*.9;
  float u=smoothstep(0.,.75,uU);
  gl_FragColor=vec4(mix(k*ken,ge/max(ga,.05),u),mix(1.,ga*ken,u));}`,
});

const mapMesh = new THREE.Mesh(mapGeometry, mapMaterial);

mapMesh.renderOrder = 1;

scene.add(mapMesh);
