/* On top of the fault: a 260 x 170 m block of ground at real scale, 1 unit = 1 m. The place is illustrative, the slip is a measured value. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clamp } from './utils.js';

const smootherstep = (t) => {
  t = clamp(t);
  return t * t * t * (t * (6 * t - 15) + 10);
};
const HALF_LENGTH = 130,
  HALF_WIDTH = 85,
  BLOCK_DEPTH = 46,
  ROAD_X = -14,
  DURATION = 48,
  TIME_STEP = 0.005,
  GRAVITY = 9.81;
let seed = 7;
const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  },
  randomBetween = (min, max) => min + (max - min) * random();
const faultZ = (x) => 0.55 * Math.sin(x * 0.71) + 0.42 * Math.sin(x * 1.93 + 1.1) + 0.3 * Math.sin(x * 0.23 + 0.4);
const groundHeight = (x, z) =>
  1.5 * Math.sin(x * 0.027 + 0.6) * Math.cos(z * 0.031) +
  0.8 * Math.sin(x * 0.061 + z * 0.043) +
  0.0016 * Math.max(0, -z - 20) ** 2;

export function createCloseup(renderer, labelContainer, isPhone, reducedMotion) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.Fog(0x000000, 330, 760);
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 1200),
    controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, {
    enableDamping: true,
    dampingFactor: 0.07,
    minDistance: 14,
    maxDistance: 430,
    maxPolarAngle: 1.5,
    enabled: false,
  });
  const sunLight = new THREE.DirectionalLight(0xffd9ae, 3.3);
  sunLight.position.set(-150, 78, -46);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.setScalar(isPhone ? 1024 : 2048);
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.25;
  Object.assign(sunLight.shadow.camera, { left: -165, right: 165, top: 110, bottom: -110, near: 20, far: 420 });
  const frontLight = new THREE.DirectionalLight(0xb9cbe6, 1.15);
  frontLight.position.set(70, 34, 220);
  scene.add(frontLight);
  scene.add(sunLight, new THREE.HemisphereLight(0xa9bfdc, 0x5a4a38, 2.1));
  const blocks = [new THREE.Group(), new THREE.Group()];
  scene.add(...blocks); // 0 north (far), 1 south (near)
  const blockAt = (z) => blocks[z < 0 ? 0 : 1];
  const withShadow = (mesh, casts = 1, receives = 1) => {
    mesh.castShadow = !!casts;
    mesh.receiveShadow = !!receives;
    return mesh;
  };

  /* Ground texture: fields and road are drawn across the fault without a break */
  const pixelsPerMetre = isPhone ? 7 : 12,
    groundCanvas = document.createElement('canvas');
  groundCanvas.width = 2 * HALF_LENGTH * pixelsPerMetre;
  groundCanvas.height = 2 * HALF_WIDTH * pixelsPerMetre;
  const groundContext = groundCanvas.getContext('2d');
  groundContext.scale(pixelsPerMetre, pixelsPerMetre);
  groundContext.translate(HALF_LENGTH, HALF_WIDTH);
  groundContext.fillStyle = '#77694a';
  groundContext.fillRect(-HALF_LENGTH, -HALF_WIDTH, 2 * HALF_LENGTH, 2 * HALF_WIDTH);
  const drawField = (x, z, width, height, baseColor, rowColor, angle, rowGap) => {
    groundContext.save();
    groundContext.beginPath();
    groundContext.rect(x, z, width, height);
    groundContext.clip();
    groundContext.fillStyle = baseColor;
    groundContext.fillRect(x, z, width, height);
    groundContext.translate(x + width / 2, z + height / 2);
    groundContext.rotate(angle);
    groundContext.fillStyle = rowColor;
    const reach = width + height;
    for (let i = -reach; i < reach; i += rowGap) {
      groundContext.globalAlpha = 0.55 + 0.35 * random();
      groundContext.fillRect(-reach, i, 2 * reach, rowGap * 0.45);
    }
    groundContext.restore();
    groundContext.globalAlpha = 1;
    groundContext.strokeStyle = 'rgba(60,54,26,.75)';
    groundContext.lineWidth = 0.9;
    groundContext.strokeRect(x, z, width, height);
  };
  drawField(-130, -85, 74, 62, '#8b7a55', '#736343', 1.45, 1.5);
  drawField(-52, -85, 30, 40, '#636c42', '#4f5834', 0.05, 1.2);
  drawField(-4, -85, 66, 70, '#a5946a', '#8b7a52', 1.52, 1.6);
  drawField(64, -85, 66, 58, '#59643c', '#48522f', 1.5, 2);
  drawField(-130, -20, 74, 58, '#94835c', '#7a6a48', 1.5, 1.6);
  drawField(-4, -13, 48, 52, '#636d43', '#4f5a35', 1.56, 1.8);
  drawField(-130, 40, 74, 45, '#5e6840', '#4b5531', 0.06, 1.7);
  drawField(-4, 41, 42, 44, '#8f7e5a', '#756546', 0.04, 1.5);
  for (let i = 0; i < (isPhone ? 9000 : 26000); i++) {
    const x = randomBetween(-HALF_LENGTH, HALF_LENGTH),
      z = randomBetween(-HALF_WIDTH, HALF_WIDTH),
      radius = randomBetween(0.1, 0.75);
    groundContext.globalAlpha = randomBetween(0.05, 0.2);
    groundContext.fillStyle = random() < 0.5 ? '#2e2a12' : '#c4ad70';
    groundContext.beginPath();
    groundContext.ellipse(x, z, radius, radius * 0.6, random() * 3, 0, 7);
    groundContext.fill();
  }
  groundContext.globalAlpha = 1;
  groundContext.fillStyle = '#77694a';
  groundContext.fillRect(44, 14, 84, 48);
  groundContext.fillStyle = '#6b6e70';
  groundContext.fillRect(48, 20, 72, 26);
  groundContext.fillStyle = '#8b7a55';
  groundContext.fillRect(ROAD_X - 5.4, -HALF_WIDTH, 10.8, 2 * HALF_WIDTH);
  groundContext.fillStyle = '#3a3b3d';
  groundContext.fillRect(ROAD_X - 3.7, -HALF_WIDTH, 7.4, 2 * HALF_WIDTH);
  groundContext.fillStyle = '#d9d5c8';
  for (let z = -HALF_WIDTH; z < HALF_WIDTH; z += 6) groundContext.fillRect(ROAD_X - 0.11, z, 0.22, 3);
  groundContext.fillRect(ROAD_X - 3.4, -HALF_WIDTH, 0.14, 2 * HALF_WIDTH);
  groundContext.fillRect(ROAD_X + 3.26, -HALF_WIDTH, 0.14, 2 * HALF_WIDTH);
  groundContext.fillStyle = '#3a3b3d';
  groundContext.fillRect(ROAD_X + 3, 30, 62, 5.4);
  const groundTexture = new THREE.CanvasTexture(groundCanvas);
  groundTexture.colorSpace = THREE.SRGBColorSpace;
  groundTexture.anisotropy = 8;
  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = 1024;
  layerCanvas.height = 256;
  {
    const context = layerCanvas.getContext('2d'),
      LAYER_COLORS = ['#4d3a22', '#6b5030', '#876a42', '#74624a', '#8f8064', '#6a6158', '#55504c', '#46444a'];
    let y = 0;
    LAYER_COLORS.forEach((color, i) => {
      const thickness = [9, 22, 34, 30, 44, 38, 44, 60][i];
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(0, 256);
      for (let x = 0; x <= 1024; x += 8)
        context.lineTo(x, y + 4 * Math.sin(x * 0.012 + i) + 2 * Math.sin(x * 0.05 + i * 2));
      context.lineTo(1024, 256);
      context.fill();
      y += thickness;
    });
    for (let i = 0; i < 5200; i++) {
      context.globalAlpha = randomBetween(0.06, 0.26);
      context.fillStyle = random() < 0.5 ? '#1d1712' : '#b9a582';
      context.fillRect(random() * 1024, random() * 256, randomBetween(1, 7), randomBetween(1, 2.4));
    }
  }
  const layerTexture = new THREE.CanvasTexture(layerCanvas);
  layerTexture.colorSpace = THREE.SRGBColorSpace;
  layerTexture.wrapS = THREE.RepeatWrapping;
  layerTexture.anisotropy = 8;
  const faultCanvas = document.createElement('canvas');
  faultCanvas.width = 1024;
  faultCanvas.height = 256;
  {
    const context = faultCanvas.getContext('2d');
    context.drawImage(layerCanvas, 0, 0);
    context.globalAlpha = 0.42;
    context.fillStyle = '#b98a5e';
    context.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 900; i++) {
      context.globalAlpha = randomBetween(0.05, 0.3);
      context.fillStyle = random() < 0.45 ? '#2a1a10' : '#f0cfa4';
      context.fillRect(random() * 1024 - 100, random() * 256, randomBetween(60, 420), randomBetween(0.5, 1.8));
    }
  }
  const faultTexture = new THREE.CanvasTexture(faultCanvas);
  faultTexture.colorSpace = THREE.SRGBColorSpace;
  faultTexture.wrapS = THREE.RepeatWrapping;
  faultTexture.anisotropy = 8;
  const faultFaceMaterial = new THREE.MeshStandardMaterial({
    map: faultTexture,
    roughness: 0.62,
    side: THREE.DoubleSide,
    emissive: 0xff5a1e,
    emissiveIntensity: 0,
  });
  const groundMaterial = new THREE.MeshStandardMaterial({ map: groundTexture, roughness: 1 }),
    tearUniforms = { uK: { value: 0 }, uD: { value: 5 }, uY: { value: 1 } },
    layerMaterial = new THREE.MeshStandardMaterial({ map: layerTexture, roughness: 1, side: THREE.DoubleSide });
  /* The ground itself tears: a raised ridge, oblique tension cracks, loose soil */
  const TEAR_GLSL = `float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gu(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gu(p)*.5+gu(p*2.1+5.)*.3+gu(p*4.7+11.)*.2;}
uniform float uK,uD,uY;
/* x: crack darkness, y: uplift, z: loose soil */
vec3 tear(vec2 p,float f){float g=clamp(uD/5.,.7,1.35),b=abs(f)/g,yol=1.-smoothstep(3.5,3.9,abs(p.x+14.)),dg=fb(p*.55),z=smoothstep(2.9,.5,b+dg*2.2-.6)*mix(1.,.0,yol*smoothstep(.35,.8,b+dg*.5));
 float v=(p.x-uY*p.y)*.7071,w=v/2.7+(fb(p*.33)-.5)*1.1,no=floor(w),l=hs(vec2(no,3.)),en=(.05+.13*l)*uK*smoothstep(3.6*(.5+l*.7),.2,b)*step(b,3.9),ca=1.-smoothstep(en*.55,en+.015,abs(fract(w)-.5));ca*=step(.004,en);
 float an=1.-smoothstep(.10,.30,abs(f+(fb(vec2(p.x*.9,2.))-.5)*1.5)/max(g*uK,.05));
 float ka=exp(-b*b*.55)*(fb(vec2(p.x*.42,p.y*.8+9.))*1.5-.22)*.95*g;return vec3(max(ca,an),ka*(1.-.55*yol),z)*vec3(smoothstep(.05,.5,uK),uK,smoothstep(.1,.8,uK));}`;
  groundMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tearUniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aF;varying float vF;varying vec2 vP;' + TEAR_GLSL,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvF=aF;vP=position.xz;if(abs(aF)<7.){vec3 y=tear(vP,aF);transformed.y+=y.y-y.x*.42*exp(-aF*aF*.12);}',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vF;varying vec2 vP;' + TEAR_GLSL)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 vec3 yr=vec3(0.);if(abs(vF)<7.){yr=tear(vP,vF);float t=fb(vP*3.1),t2=gu(vP*11.);vec3 to=mix(vec3(.105,.068,.038),vec3(.27,.195,.12),t*.75+t2*.35);diffuseColor.rgb=mix(diffuseColor.rgb,to,yr.z*.96);diffuseColor.rgb*=mix(1.,.045,yr.x);}`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
 if(abs(vF)<7.&&uK>.01){vec3 dn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(dn,normal)<0.)dn=-dn;float e=.09;vec2 gr=vec2(fb((vP+vec2(e,0.))*2.6)-fb((vP-vec2(e,0.))*2.6),fb((vP+vec2(0.,e))*2.6)-fb((vP-vec2(0.,e))*2.6));normal=normalize(mix(normal,dn,clamp(yr.z+yr.y,0.,1.)*.75)+(viewMatrix*vec4(-gr.x,0.,-gr.y,0.)).xyz*yr.z*1.5);}`,
      );
  };
  for (const side of [0, 1]) {
    const columns = isPhone ? 180 : 460,
      rows = isPhone ? 40 : 64,
      positions = [],
      uvs = [],
      indices = [],
      faultDistances = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const x = -HALF_LENGTH + (2 * HALF_LENGTH * i) / columns,
          fraction = (j / rows) ** 2.1,
          z = side ? faultZ(x) + (HALF_WIDTH - faultZ(x)) * fraction : faultZ(x) - (HALF_WIDTH + faultZ(x)) * fraction;
        positions.push(x, groundHeight(x, z), z);
        faultDistances.push(z - faultZ(x));
        uvs.push((x + HALF_LENGTH) / (2 * HALF_LENGTH), 1 - (z + HALF_WIDTH) / (2 * HALF_WIDTH));
        if (i < columns && j < rows) {
          const a = j * (columns + 1) + i,
            b = a + 1,
            c = a + columns + 1,
            d = c + 1;
          side ? indices.push(a, c, b, b, c, d) : indices.push(a, b, c, b, d, c);
        }
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('aF', new THREE.Float32BufferAttribute(faultDistances, 1));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    blocks[side].add(withShadow(new THREE.Mesh(geometry, groundMaterial), 0));
    const addWall = (pointAt, steps, material = layerMaterial) => {
      const positions = [],
        uvs = [],
        indices = [];
      for (let i = 0; i <= steps; i++) {
        const [x, z, along] = pointAt(i / steps);
        positions.push(x, groundHeight(x, z), z, x, -BLOCK_DEPTH, z);
        uvs.push(along / 95, 1, along / 95, 0);
        if (i) indices.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      blocks[side].add(withShadow(new THREE.Mesh(geometry, material), 0));
    };
    const direction = side ? 1 : -1;
    addWall((t) => [-HALF_LENGTH + 2 * HALF_LENGTH * t, direction * HALF_WIDTH, 2 * HALF_LENGTH * t], 90);
    addWall(
      (t) => [-HALF_LENGTH + 2 * HALF_LENGTH * t, faultZ(-HALF_LENGTH + 2 * HALF_LENGTH * t), 2 * HALF_LENGTH * t],
      160,
      faultFaceMaterial,
    );
    for (const end of [-HALF_LENGTH, HALF_LENGTH])
      addWall((t) => [end, faultZ(end) + (direction * HALF_WIDTH - faultZ(end)) * t, HALF_WIDTH * t + 30], 30);
  }

  /* Trace of the fault plane on the block ends */
  const traceUniforms = { uA: { value: 0.4 }, uZ: { value: 0 } },
    faultTrace = new THREE.Group();
  for (const x of [-HALF_LENGTH - 0.12, HALF_LENGTH + 0.12]) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, BLOCK_DEPTH, 1, 1).rotateY(Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: traceUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float uA,uZ;varying vec2 vU;${TEAR_GLSL.split('uniform')[0]}void main(){float x=(vU.x-.5)*5.+(fb(vec2(vU.y*9.,1.))-.5)*1.1,k=1.-smoothstep(.05,.17,abs(x)),h=exp(-x*x*2.4),n=.7+.3*sin(vU.y*22.-uZ*2.);gl_FragColor=vec4(vec3(1.,.66,.34)*k*(.5+uA)+vec3(1.,.28,.07)*h*uA*n,1.)*smoothstep(0.,.25,vU.y);}`,
      }),
    );
    mesh.position.set(x, groundHeight(x, 0) - BLOCK_DEPTH / 2, faultZ(x));
    faultTrace.add(mesh);
  }
  scene.add(faultTrace);
  /* Motion arrows */
  const arrowMaterial = new THREE.MeshBasicMaterial({
      color: 0x9fe3f5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    }),
    arrowShape = new THREE.Shape(
      [
        [-7, -0.45],
        [3.2, -0.45],
        [3.2, -1.7],
        [7, 0],
        [3.2, 1.7],
        [3.2, 0.45],
        [-7, 0.45],
      ].map((point) => new THREE.Vector2(...point)),
    ),
    arrows = [];
  for (const [side, z] of [
    [0, -13],
    [1, 13],
  ])
    for (const x of [-84, 14, 98]) {
      const geometry = new THREE.ShapeGeometry(arrowShape).rotateX(-Math.PI / 2),
        arrow = new THREE.Mesh(geometry, arrowMaterial);
      arrow.userData = { x, z, side };
      arrow.renderOrder = 3;
      blocks[side].add(arrow);
      arrows.push(arrow);
    }
  /* Cracks and raised soil */
  const asphaltMaterial = new THREE.MeshStandardMaterial({ color: 0x3d3e40, roughness: 0.95, flatShading: true });
  const CLOD_COUNT = isPhone ? 500 : 1700,
    clodMesh = withShadow(
      new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
        CLOD_COUNT,
      ),
    ),
    clods = Array.from({ length: CLOD_COUNT }, () => {
      const z = (random() + random() + random() - 1.5) * 2.1;
      return {
        x: randomBetween(-HALF_LENGTH + 1, HALF_LENGTH - 1),
        z,
        size: (0.035 + 0.21 * random() ** 3) * (random() < 0.03 ? 1.7 : 1),
        rotation: random() * 6,
        delay: random() * 0.35,
        side: random() < 0.5 ? 0 : 1,
      };
    });
  scene.add(clodMesh);
  for (let i = 0; i < CLOD_COUNT; i++)
    clodMesh.setColorAt(
      i,
      new THREE.Color().setHSL(0.08 + randomBetween(-0.012, 0.012), 0.34, randomBetween(0.13, 0.24)),
    );

  const asphaltPieces = Array.from({ length: isPhone ? 14 : 26 }, (_, i) => {
    const side = i % 2,
      geometry = new THREE.CylinderGeometry(1, 1, 0.16, 5 + (i % 3)),
      position = geometry.attributes.position;
    for (let vertex = 0; vertex < position.count; vertex++) {
      const angle = Math.atan2(position.getZ(vertex), position.getX(vertex)),
        scaling = 0.72 + 0.34 * Math.sin(angle * 2.3 + i * 1.7);
      position.setX(vertex, position.getX(vertex) * scaling);
      position.setZ(vertex, position.getZ(vertex) * scaling);
    }
    geometry.computeVertexNormals();
    const piece = withShadow(new THREE.Mesh(geometry, asphaltMaterial));
    piece.userData = {
      x: ROAD_X + randomBetween(-3.5, 3.5),
      z: (side ? 1 : -1) * randomBetween(0.1, 1.5),
      side,
      size: randomBetween(0.35, 0.95),
      rotation: random() * 6,
      tilt: randomBetween(-0.5, 0.5),
      roll: randomBetween(-0.45, 0.45),
      delay: random() * 0.4,
    };
    scene.add(piece);
    return piece;
  });
  /* Trees */
  const trees = [];
  for (let z = -78; z <= 80; z += 6.2)
    if (Math.abs(z) > 3) trees.push({ x: 42 + randomBetween(-0.5, 0.5), z, height: randomBetween(11, 15), type: 0 });
  for (let i = 0; i < 60; i++) {
    const x = randomBetween(-126, 126),
      z = randomBetween(-82, 82);
    if (Math.abs(z) < 7 || Math.abs(x - ROAD_X) < 8 || (x > 40 && z > 6 && z < 66) || Math.abs(x - 42) < 5) continue;
    trees.push({ x, z, height: randomBetween(4, 7.5), type: 1 });
  }
  const treeCount = trees.length,
    crownGeometries = [new THREE.IcosahedronGeometry(1, 2), new THREE.IcosahedronGeometry(1, 2)];
  for (const geometry of crownGeometries) {
    const position = geometry.attributes.position,
      vertex = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i);
      const scaling =
        1 +
        0.17 * Math.sin(vertex.x * 7 + vertex.y * 5) * Math.cos(vertex.z * 8 + vertex.y * 3) +
        0.1 * Math.sin(vertex.y * 15 + vertex.x * 11);
      position.setXYZ(i, vertex.x * scaling, vertex.y * scaling, vertex.z * scaling);
    }
    geometry.computeVertexNormals();
  }
  const crownMeshes = [0, 1].map((type) =>
    withShadow(
      new THREE.InstancedMesh(
        crownGeometries[type],
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
        trees.filter((tree) => tree.type === type).length,
      ),
    ),
  );
  const trunkMesh = withShadow(
    new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.24, 1, 6).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 }),
      treeCount,
    ),
  );
  scene.add(...crownMeshes, trunkMesh);
  {
    const counts = [0, 0];
    trees.forEach((tree) => {
      tree.index = counts[tree.type]++;
      crownMeshes[tree.type].setColorAt(
        tree.index,
        new THREE.Color().setHSL(tree.type ? 0.2 : 0.23, tree.type ? 0.3 : 0.36, randomBetween(0.15, 0.24)),
      );
    });
  }

  /* Stone wall, crosses the fault at a right angle */
  const stones = [];
  for (let z = -82; z < 83; z += 1.15)
    for (let course = 0; course < 2; course++)
      stones.push({
        x: -54 + randomBetween(-0.12, 0.12),
        z: z + course * 0.5,
        y: 0.3 + course * 0.55,
        rotation: randomBetween(-0.2, 0.2),
        size: randomBetween(0.85, 1.12),
      });
  const stoneMesh = withShadow(
    new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.75, 0.6, 1.12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
      stones.length,
    ),
  );
  stones.forEach((stone, i) => stoneMesh.setColorAt(i, new THREE.Color().setHSL(0.09, 0.1, randomBetween(0.36, 0.56))));
  scene.add(stoneMesh);

  /* Power line */
  const poles = [
    [-118, -66],
    [-86, -32],
    [-68, -9],
    [-40, 24],
    [-22, 58],
    [-8, 82],
  ].map(([x, z]) => {
    const group = new THREE.Group(),
      material = new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 1 });
    const post = withShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 10, 7).translate(0, 5, 0), material)),
      crossbar = withShadow(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18).translate(0, 9.3, 0), material));
    crossbar.rotation.y = 0.8;
    group.add(post, crossbar);
    group.position.set(x, groundHeight(x, z), z);
    blockAt(z).add(group);
    return { group, x, z, side: z < 0 ? 0 : 1 };
  });
  const WIRE_STEPS = 14,
    wires = [-1.1, 0, 1.1].map(() => {
      const wire = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: 0x8d8a84, transparent: true, opacity: 0.75 }),
      );
      wire.geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array(((poles.length - 1) * WIRE_STEPS + 1) * 3), 3),
      );
      wire.frustumCulled = false;
      scene.add(wire);
      return wire;
    });

  /* Buildings */
  const createFacade = (width, height, windows, color) => {
    const canvas = document.createElement('canvas'),
      lightCanvas = document.createElement('canvas');
    canvas.width = lightCanvas.width = width;
    canvas.height = lightCanvas.height = height;
    const context = canvas.getContext('2d'),
      lightContext = lightCanvas.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    lightContext.fillStyle = '#000';
    lightContext.fillRect(0, 0, width, height);
    for (let i = 0; i < (width * height) / 90; i++) {
      context.globalAlpha = 0.08;
      context.fillStyle = random() < 0.5 ? '#000' : '#fff';
      context.fillRect(random() * width, random() * height, 3, 3);
    }
    context.globalAlpha = 1;
    const spacing = width / windows;
    for (let i = 0; i < windows; i++) {
      const x = i * spacing + spacing * 0.24,
        windowWidth = spacing * 0.52;
      context.fillStyle = '#d8d0c2';
      context.fillRect(x - 3, height * 0.24 - 3, windowWidth + 6, height * 0.5 + 6);
      context.fillStyle = '#1c2730';
      context.fillRect(x, height * 0.24, windowWidth, height * 0.5);
      context.fillStyle = '#d8d0c2';
      context.fillRect(x + windowWidth / 2 - 1.5, height * 0.24, 3, height * 0.5);
      if (random() < 0.58) {
        lightContext.fillStyle = random() < 0.7 ? '#ffc26b' : '#ffe2b0';
        lightContext.fillRect(x, height * 0.24, windowWidth, height * 0.5);
      }
    }
    const texture = new THREE.CanvasTexture(canvas),
      lightTexture = new THREE.CanvasTexture(lightCanvas);
    texture.colorSpace = lightTexture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: lightTexture,
      emissive: 0xffffff,
      emissiveIntensity: 1.3,
      roughness: 0.9,
    });
  };
  const litMaterials = [];
  const addBuilding = (floors, width, depth, x, z, color) => {
    const group = new THREE.Group(),
      storeys = [],
      concrete = new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 1 });
    group.position.set(x, groundHeight(x, z) - 0.2, z);
    for (let i = 0; i < floors; i++) {
      const storey = new THREE.Group(),
        front = createFacade(384, 96, Math.round(width / 3), color),
        sideWall = createFacade(256, 96, Math.round(depth / 3), color);
      litMaterials.push(front, sideWall);
      storey.add(
        withShadow(
          new THREE.Mesh(new THREE.BoxGeometry(width, 3, depth).translate(0, 1.5, 0), [
            sideWall,
            sideWall,
            concrete,
            concrete,
            front,
            front,
          ]),
        ),
        withShadow(new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.26, depth + 0.7).translate(0, 3, 0), concrete)),
      );
      if (i) {
        for (const offset of [-width / 4, width / 4])
          storey.add(
            withShadow(
              new THREE.Mesh(
                new THREE.BoxGeometry(width / 4.2, 0.95, 1.1).translate(offset, 0.5, depth / 2 + 0.55),
                concrete,
              ),
            ),
          );
      }
      storey.position.y = i * 3;
      group.add(storey);
      storeys.push(storey);
    }
    const roofRoom = new THREE.Group();
    roofRoom.add(
      withShadow(new THREE.Mesh(new THREE.BoxGeometry(width * 0.32, 2.2, depth * 0.3).translate(0, 1.2, 0), concrete)),
    );
    roofRoom.position.y = floors * 3;
    group.add(roofRoom);
    storeys.push(roofRoom);
    blockAt(z).add(group);
    return {
      floors,
      height: floors * 3,
      group,
      storeys,
      period: 0.1 * floors,
      z,
      x,
      swayX: null,
      swayZ: null,
      maxSway: 0,
    };
  };
  const buildings = [
    addBuilding(2, 12, 10, 57, 34, '#a98f6d'),
    addBuilding(5, 14, 12, 79, 33, '#8e9a9c'),
    addBuilding(10, 15, 13, 104, 32, '#a5836e'),
  ];
  const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x8a4027, roughness: 1, flatShading: true });
  const addHouse = (x, z, rotation, width = 9, depth = 7) => {
    const house = new THREE.Group(),
      front = createFacade(256, 96, 3, ['#c9b892', '#b7a78a', '#d3c8b2'][Math.floor(random() * 3)]),
      sideWall = createFacade(256, 96, 2, '#bdae8e');
    litMaterials.push(front, sideWall);
    house.add(
      withShadow(
        new THREE.Mesh(new THREE.BoxGeometry(width, 3.2, depth).translate(0, 1.6, 0), [
          sideWall,
          sideWall,
          roofMaterial,
          roofMaterial,
          front,
          front,
        ]),
      ),
    );
    const roof = new THREE.BufferGeometry(),
      eaveX = width / 2 + 0.6,
      eaveZ = depth / 2 + 0.6,
      eaveY = 3.1,
      ridgeY = 5.3;
    roof.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          -eaveX,
          eaveY,
          eaveZ,
          eaveX,
          eaveY,
          eaveZ,
          eaveX,
          ridgeY,
          0,
          -eaveX,
          eaveY,
          eaveZ,
          eaveX,
          ridgeY,
          0,
          -eaveX,
          ridgeY,
          0,
          eaveX,
          eaveY,
          -eaveZ,
          -eaveX,
          eaveY,
          -eaveZ,
          -eaveX,
          ridgeY,
          0,
          eaveX,
          eaveY,
          -eaveZ,
          -eaveX,
          ridgeY,
          0,
          eaveX,
          ridgeY,
          0,
          -eaveX,
          eaveY,
          -eaveZ,
          -eaveX,
          eaveY,
          eaveZ,
          -eaveX,
          ridgeY,
          0,
          eaveX,
          eaveY,
          eaveZ,
          eaveX,
          eaveY,
          -eaveZ,
          eaveX,
          ridgeY,
          0,
        ],
        3,
      ),
    );
    roof.computeVertexNormals();
    house.add(withShadow(new THREE.Mesh(roof, roofMaterial)));
    house.position.set(x, groundHeight(x, z) - 0.15, z);
    house.rotation.y = rotation;
    blockAt(z).add(house);
  };
  [
    [-34, -38, 0.2],
    [-38, -56, -0.3],
    [14, -34, 0.1],
    [28, -52, 0.5],
    [76, -40, -0.2],
    [98, -56, 0.3],
    [60, -62, 0.1],
    [-92, -54, 0.4],
    [-36, 44, 0.15],
    [-84, 54, -0.2],
    [18, 62, 0.1],
    [-106, 18, 0.3],
  ].forEach((house) => addHouse(...house));
  const addCar = (z, color, lane) => {
    const car = new THREE.Group(),
      paint = new THREE.MeshStandardMaterial({ color: color, roughness: 0.4, metalness: 0.3 }),
      glass = new THREE.MeshStandardMaterial({ color: 0x12181d, roughness: 0.2 });
    car.add(
      withShadow(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 4.4).translate(0, 0.75, 0), paint)),
      withShadow(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.3).translate(0, 1.4, -0.2), glass)),
    );
    car.position.set(ROAD_X + lane * 1.8, groundHeight(ROAD_X, z) + 0.02, z);
    blockAt(z).add(car);
  };
  addCar(17, 0xb8bcc0, 1);
  addCar(-26, 0x8c2f22, -1);
  addCar(52, 0x32495e, -1);

  /* Dust */
  const DUST_COUNT = isPhone ? 500 : 1500,
    dustPositions = [],
    dustRandoms = [];
  for (let i = 0; i < DUST_COUNT; i++) {
    const x = randomBetween(-HALF_LENGTH, HALF_LENGTH);
    dustPositions.push(x, groundHeight(x, 0), faultZ(x) + randomBetween(-1, 1));
    dustRandoms.push(random(), random(), random());
  }
  const dust = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      uniforms: { uY: { value: -1 }, uB: { value: 600 }, uS: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 aR;uniform float uY,uB,uS;varying float vA;void main(){float y=uY-aR.x*3.2,o=6.+aR.y*9.;vec3 p=position;float k=1.-exp(-max(y,0.)*.55);p.y+=k*(1.5+aR.z*8.)*uS;p.z+=(aR.y-.5)*k*20.*uS;p.x+=k*(3.+aR.z*7.);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=y<=0.||y>o?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp((2.5+k*9.)*uB/-q.z,1.,220.);vA=smoothstep(0.,.5,y)*(1.-smoothstep(o*.35,o,y))*.115;}`,
      fragmentShader: `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(.72,.60,.46,vA*pow(1.-r,1.4));}`,
    }),
  );
  dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
  dust.geometry.setAttribute('aR', new THREE.Float32BufferAttribute(dustRandoms, 3));
  dust.frustumCulled = false;
  dust.renderOrder = 9;
  scene.add(dust);

  /* Slip measuring line */
  const measureLine = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x9fe3f5, depthTest: false, transparent: true }),
  );
  measureLine.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  measureLine.frustumCulled = false;
  measureLine.renderOrder = 10;
  scene.add(measureLine);
  const createLabel = (className = '') => {
      const element = document.createElement('span');
      element.className = className;
      element.style.display = 'none';
      labelContainer.append(element);
      return element;
    },
    buildingLabels = buildings.map(() => createLabel()),
    slipLabel = createLabel('f');

  /* Motion: all 48 seconds are computed up front, so the view can be scrubbed */
  const stepCount = Math.round(DURATION / TIME_STEP) + 1;
  let params = {},
    time = 0,
    flight = null,
    width = 1,
    height = 1,
    shakeOn = !reducedMotion;
  const displacement = [0, 1, 2].map(() => new Float32Array(stepCount)),
    acceleration = [0, 1].map(() => new Float32Array(stepCount)),
    treeSway = [0, 1].map(() => new Float32Array(stepCount)),
    slipProgress = new Float32Array(stepCount),
    motion = new Float32Array(stepCount);
  buildings.forEach((building) => {
    building.swayX = new Float32Array(stepCount);
    building.swayZ = new Float32Array(stepCount);
  });
  function solveOscillator(groundAcceleration, period, damping, result) {
    const omega = (2 * Math.PI) / period;
    let x = 0,
      velocity = 0;
    for (let i = 0; i < stepCount; i++) {
      velocity += (-groundAcceleration[i] - 2 * damping * omega * velocity - omega * omega * x) * TIME_STEP;
      x += velocity * TIME_STEP;
      result[i] = x;
    }
  }
  function computeMotion(quake, soil) {
    seed = 20011;
    params = {
      ...quake,
      soil,
      pArrival: quake.distance / 6,
      sArrival: quake.distance / 3.5,
      ruptureArrival: quake.distance / 3,
      riseTime: Math.max(2.2, quake.slip / 1.5),
    };
    const soft = soil === 'soft',
      minFrequency = soft ? 0.55 : 1.3,
      maxFrequency = soft ? 2.1 : 6.5,
      peakAcceleration = (soft ? 0.62 : 0.42) * GRAVITY,
      WAVE_COUNT = 26;
    const waves = [0, 1, 2].map((axis) =>
      Array.from({ length: WAVE_COUNT }, (_, i) => {
        const frequency =
          axis === 2
            ? randomBetween(4, 11)
            : minFrequency * (maxFrequency / minFrequency) ** ((i + random()) / WAVE_COUNT);
        return [
          frequency * 2 * Math.PI,
          random() * 6.283,
          axis === 2 ? 1 : (soft ? 1 : Math.sqrt(1 / frequency)) * randomBetween(0.6, 1.3),
        ];
      }),
    );
    const sEnvelope = (t) =>
        t < params.sArrival
          ? 0
          : Math.min(1, (t - params.sArrival) / 1.4) *
            (t < params.ruptureArrival + params.riseTime + 2
              ? 1
              : Math.exp(-(t - params.ruptureArrival - params.riseTime - 2) / 6.5)),
      pEnvelope = (t) =>
        t < params.pArrival
          ? 0
          : Math.min(1, (t - params.pArrival) / 0.5) *
            Math.exp(-(t - params.pArrival) / Math.max(5, params.sArrival - params.pArrival + 3));
    let maxAcceleration = 0,
      maxDisplacement = 0;
    for (let i = 0; i < stepCount; i++) {
      const t = i * TIME_STEP,
        sLevel = sEnvelope(t),
        pLevel = pEnvelope(t);
      for (const axis of [0, 1]) {
        let accelerationSum = 0,
          displacementSum = 0;
        for (const [omega, phase, amplitude] of waves[axis]) {
          const wave = amplitude * Math.sin(omega * t + phase);
          accelerationSum += wave;
          displacementSum -= wave / (omega * omega);
        }
        acceleration[axis][i] = accelerationSum * sLevel;
        displacement[axis][i] = displacementSum * sLevel;
        maxAcceleration = Math.max(maxAcceleration, Math.abs(accelerationSum * sLevel));
        maxDisplacement = Math.max(maxDisplacement, Math.abs(displacementSum * sLevel));
      }
      let vertical = 0;
      for (const [omega, phase] of waves[2]) vertical += Math.sin(omega * t + phase);
      displacement[2][i] = (vertical / 5) * (pLevel * 0.055 + sLevel * 0.05);
      motion[i] = (vertical / 9) * pLevel * 0.22;
      slipProgress[i] = smootherstep((t - params.ruptureArrival) / params.riseTime);
    }
    const peakDisplacement = soft ? 0.34 : 0.2;
    for (let i = 0; i < stepCount; i++) {
      for (const axis of [0, 1]) {
        acceleration[axis][i] *= peakAcceleration / maxAcceleration;
        displacement[axis][i] *= (peakDisplacement / maxDisplacement) * (axis ? 0.75 : 1);
      }
      motion[i] = motion[i] + acceleration[0][i] / peakAcceleration;
    }
    buildings.forEach((building) => {
      solveOscillator(acceleration[0], building.period, 0.05, building.swayX);
      solveOscillator(acceleration[1], building.period * 0.95, 0.05, building.swayZ);
      let largest = 0;
      for (let i = 0; i < stepCount; i++) largest = Math.max(largest, Math.hypot(building.swayX[i], building.swayZ[i]));
      building.maxSway = largest;
    });
    solveOscillator(acceleration[0], 0.8, 0.07, treeSway[0]);
    solveOscillator(acceleration[1], 0.8, 0.07, treeSway[1]);
  }
  const matrix = new THREE.Matrix4(),
    quaternion = new THREE.Quaternion(),
    euler = new THREE.Euler(),
    vector = new THREE.Vector3(),
    scale = new THREE.Vector3();
  function updateScene() {
    const index = clamp(Math.floor(time / TIME_STEP), 0, stepCount - 1),
      slip = slipProgress[index],
      maxSlip = params.slip,
      direction = params.direction,
      shake = shakeOn ? 1 : 0,
      shakeX = displacement[0][index] * shake,
      shakeZ = displacement[1][index] * shake,
      shakeY = displacement[2][index] * shake;
    blocks[0].position.set(((direction * maxSlip) / 2) * slip + shakeX, shakeY, shakeZ);
    blocks[1].position.set(((-direction * maxSlip) / 2) * slip + shakeX, shakeY, shakeZ);
    const blockX = [blocks[0].position.x, blocks[1].position.x];
    faultTrace.position.set(shakeX, shakeY, shakeZ);
    const glow = Math.exp(-(((time - params.ruptureArrival - params.riseTime * 0.4) / 2.4) ** 2));
    traceUniforms.uA.value = 0.28 + 1.1 * glow;
    traceUniforms.uZ.value = time;
    faultTrace.children.forEach((mesh, meshIndex) => {
      mesh.position.x = (meshIndex ? 1 : -1) * (HALF_LENGTH + 0.18 + (maxSlip / 2) * slip);
    });
    faultFaceMaterial.emissiveIntensity = 0.05 + 0.5 * glow;
    tearUniforms.uK.value = slip;
    tearUniforms.uD.value = maxSlip;
    tearUniforms.uY.value = direction;
    arrowMaterial.opacity =
      0.85 *
      clamp(slip * 3) *
      (time < params.ruptureArrival + params.riseTime + 9
        ? 1
        : Math.max(0.35, 1 - (time - params.ruptureArrival - params.riseTime - 9) / 4));
    for (const arrow of arrows) {
      const data = arrow.userData,
        sign = (data.side ? -1 : 1) * direction;
      arrow.position.set(data.x, groundHeight(data.x, data.z) + 0.35, data.z);
      arrow.scale.set(sign * (0.55 + 0.45 * slip), 1, 1);
      arrow.visible = slip > 0.01;
    }
    for (const piece of asphaltPieces) {
      const data = piece.userData,
        lift = clamp((slip - data.delay * 0.5) / 0.6);
      piece.visible = lift > 0;
      piece.position.set(
        data.x + (data.side ? blockX[1] : blockX[0]),
        groundHeight(ROAD_X, 0) + 0.05 + lift * 0.2 * (1 + data.size) + shakeY,
        faultZ(ROAD_X) + data.z + shakeZ,
      );
      piece.rotation.set(data.tilt * lift, data.rotation + data.roll * lift, data.roll * lift);
      piece.scale.setScalar(data.size);
    }
    trees.forEach((tree, j) => {
      const side = tree.z < 0 ? 0 : 1,
        sway = tree.type ? 0.5 : 1;
      euler.set(
        clamp(((treeSway[1][index] * 2.2) / tree.height) * sway, -0.2, 0.2) * shake,
        0,
        clamp(((-treeSway[0][index] * 2.2) / tree.height) * sway, -0.2, 0.2) * shake,
      );
      quaternion.setFromEuler(euler);
      vector.set(tree.x + blockX[side], groundHeight(tree.x, tree.z) + shakeY - 0.1, tree.z + shakeZ);
      const foot = vector.clone();
      matrix.compose(vector, quaternion, scale.set(1, tree.height * 0.5, 1));
      trunkMesh.setMatrixAt(j, matrix);
      vector
        .set(0, tree.type ? tree.height * 0.62 : tree.height * 0.56, 0)
        .applyQuaternion(quaternion)
        .add(foot);
      matrix.compose(
        vector,
        quaternion,
        tree.type
          ? scale.set(tree.height * 0.42, tree.height * 0.38, tree.height * 0.42)
          : scale.set(tree.height * 0.105, tree.height * 0.47, tree.height * 0.105),
      );
      crownMeshes[tree.type].setMatrixAt(tree.index, matrix);
    });
    trunkMesh.instanceMatrix.needsUpdate =
      crownMeshes[0].instanceMatrix.needsUpdate =
      crownMeshes[1].instanceMatrix.needsUpdate =
        true;
    stones.forEach((stone, j) => {
      const broken = Math.abs(stone.z) < 2.4 ? slip : 0;
      euler.set(broken * stone.rotation * 3, stone.rotation * (1 + 3 * broken), broken * stone.rotation * 4);
      quaternion.setFromEuler(euler);
      const side = stone.z < 0 ? 0 : 1;
      vector.set(
        stone.x + blockX[side] + broken * stone.rotation * 5,
        groundHeight(stone.x, stone.z) + stone.y + shakeY - broken * stone.y * 0.5,
        stone.z + shakeZ,
      );
      matrix.compose(vector, quaternion, scale.setScalar(stone.size));
      stoneMesh.setMatrixAt(j, matrix);
    });
    stoneMesh.instanceMatrix.needsUpdate = true;
    clods.forEach((clod, j) => {
      const size = clod.size * clamp((slip - clod.delay) / (1 - clod.delay)) * clamp(maxSlip / 5, 0.7, 1.25);
      euler.set(clod.rotation, clod.rotation * 2 + slip * 2 * (clod.side ? 1 : -1), clod.rotation * 0.5);
      quaternion.setFromEuler(euler);
      const x = clod.x + blockX[clod.side] - shakeX;
      vector.set(
        x + shakeX,
        groundHeight(clod.x, 0) +
          size * 0.4 +
          shakeY +
          slip * 0.34 * Math.exp(-clod.z * clod.z * 0.5) * (0.5 + 0.5 * Math.sin(clod.x * 1.3)),
        faultZ(clod.x) + clod.z * (0.4 + 0.6 * slip) + shakeZ,
      );
      matrix.compose(vector, quaternion, scale.set(size * 1.25, size * 0.8, size));
      clodMesh.setMatrixAt(j, matrix);
    });
    clodMesh.instanceMatrix.needsUpdate = true;
    clodMesh.visible = slip > 0.01;
    for (const building of buildings)
      building.storeys.forEach((storey, j) => {
        const share = (j / building.floors) ** 1.2;
        storey.position.x =
          clamp(building.swayX[index] * 2.4, -building.height * 0.06, building.height * 0.06) * share * shake;
        storey.position.z =
          clamp(building.swayZ[index] * 2.4, -building.height * 0.06, building.height * 0.06) * share * shake;
      });
    wires.forEach((wire, wireIndex) => {
      const position = wire.geometry.attributes.position,
        offset = (wireIndex - 1) * 1.15;
      let vertex = 0;
      for (let j = 0; j < poles.length - 1; j++) {
        const from = poles[j],
          to = poles[j + 1];
        for (let step = j ? 1 : 0; step <= WIRE_STEPS; step++) {
          const fraction = step / WIRE_STEPS,
            sag = 4 * fraction * (1 - fraction);
          position.setXYZ(
            vertex++,
            (from.x + blockX[from.side]) * (1 - fraction) +
              (to.x + blockX[to.side]) * fraction +
              offset * 0.7 +
              sag * treeSway[0][index] * 3 * shake,
            groundHeight(from.x, from.z) * (1 - fraction) +
              groundHeight(to.x, to.z) * fraction +
              9.4 -
              sag * 1.9 +
              shakeY,
            from.z * (1 - fraction) + to.z * fraction - offset * 0.7 + shakeZ + sag * treeSway[1][index] * 3 * shake,
          );
        }
      }
      position.needsUpdate = true;
    });
    const sinceS = time - params.sArrival,
      power =
        sinceS < 0
          ? 1
          : sinceS < 2.6
            ? Math.sin(time * 37) * Math.sin(time * 13) > -0.15
              ? 1
              : 0.12
            : Math.max(0, 1 - (sinceS - 2.6) * 4);
    for (const material of litMaterials) material.emissiveIntensity = 1.3 * power;
    dust.material.uniforms.uY.value = time - params.ruptureArrival;
    dust.material.uniforms.uS.value = clamp(params.slip / 5, 0.6, 1.3);
    const roadNorth = ROAD_X + blockX[0],
      roadSouth = ROAD_X + blockX[1],
      roadY = groundHeight(ROAD_X, 0) + 1.1;
    measureLine.visible = slip > 0.05;
    measureLine.geometry.attributes.position.array.set([
      roadNorth,
      roadY,
      -0.2,
      roadSouth,
      roadY,
      -0.2,
      roadNorth,
      roadY - 1,
      -3.4,
      roadNorth,
      roadY + 0.7,
      -0.2,
      roadSouth,
      roadY - 1,
      3.4,
      roadSouth,
      roadY + 0.7,
      -0.2,
    ]);
    measureLine.geometry.attributes.position.needsUpdate = true;
    return { index, slip };
  }
  const VIEWS = {
    overview: [
      [-6, -12, 4],
      [-92, 92, 232],
    ],
    road: [
      [ROAD_X + 2, -1, -1],
      [ROAD_X - 13, 12, 25],
    ],
    buildings: [
      [72, 11, 22],
      [26, 27, 124],
    ],
    section: [
      [HALF_LENGTH - 10, -15, 0],
      [HALF_LENGTH + 92, 20, 58],
    ],
  };
  function setView(name, duration = 1.8) {
    const [look, eye] = VIEWS[name],
      aspect = camera.aspect,
      distanceFactor = Math.max(1, (name === 'overview' ? 1.55 : 1.25) / aspect),
      target = new THREE.Vector3(...look),
      position = new THREE.Vector3(...eye).sub(target).multiplyScalar(distanceFactor).add(target);
    if (name === 'section') position.z *= params.direction || 1;
    if (aspect < 1 && name === 'overview') target.x = position.x = 6;
    if (aspect > 1 && name !== 'overview') {
      const shift = name === 'road' ? -3.5 : name === 'section' ? 0 : -16;
      target.x += shift;
      position.x += shift;
    }
    if (reducedMotion || !duration) {
      camera.position.copy(position);
      controls.target.copy(target);
      flight = null;
    } else
      flight = {
        progress: 0,
        duration,
        fromPosition: camera.position.clone(),
        fromTarget: controls.target.clone(),
        toPosition: position,
        toTarget: target,
      };
  }
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (event.buttons && Math.hypot(event.movementX, event.movementY) > 2) flight = null;
  });
  renderer.domElement.addEventListener('wheel', () => (flight = null), { passive: true });
  const placeLabel = (element, text, point, labelWidth = 90, offsetY = 0) => {
    vector.copy(point).project(camera);
    const x = ((vector.x + 1) / 2) * width - labelWidth / 2,
      y = ((1 - vector.y) / 2) * height + offsetY,
      visible =
        vector.z < 1 &&
        x > (width > 700 ? 320 : 4) &&
        x < width - labelWidth &&
        y > (width > 700 ? 70 : 262) &&
        y < height - 40;
    element.style.display = visible ? '' : 'none';
    if (visible) {
      if (element.textContent !== text) element.textContent = text;
      element.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  };
  return {
    duration: DURATION,
    get time() {
      return time;
    },
    set time(value) {
      time = clamp(value, 0, DURATION);
    },
    get params() {
      return params;
    },
    motion,
    open(quake, soil) {
      computeMotion(quake, soil);
      time = 0;
      controls.enabled = true;
    },
    setSoil(soil) {
      computeMotion(params, soil);
    },
    setView,
    setShake(value) {
      shakeOn = value;
    },
    zoomBy(factor) {
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor).clampLength(15, 425);
      flight = {
        progress: 0,
        duration: 0.5,
        fromPosition: camera.position.clone(),
        fromTarget: controls.target.clone(),
        toPosition: offset.add(controls.target),
        toTarget: controls.target.clone(),
      };
    },
    close() {
      controls.enabled = false;
      for (const label of [...buildingLabels, slipLabel]) label.style.display = 'none';
    },
    resize(newWidth, newHeight) {
      width = newWidth;
      height = newHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      dust.material.uniforms.uB.value =
        (newHeight * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    },
    slip: () => params.slip * slipProgress[clamp(Math.floor(time / TIME_STEP), 0, stepCount - 1)],
    render(delta) {
      const { index, slip } = updateScene();
      if (flight) {
        flight.progress += delta / flight.duration;
        const eased = flight.progress < 0.5 ? 4 * flight.progress ** 3 : 1 - (2 - 2 * clamp(flight.progress)) ** 3 / 2;
        camera.position.lerpVectors(flight.fromPosition, flight.toPosition, clamp(eased));
        controls.target.lerpVectors(flight.fromTarget, flight.toTarget, clamp(eased));
        if (flight.progress >= 1) flight = null;
      }
      controls.update();
      const savedColorSpace = renderer.outputColorSpace,
        savedToneMapping = renderer.toneMapping;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.render(scene, camera);
      renderer.outputColorSpace = savedColorSpace;
      renderer.toneMapping = savedToneMapping;
      buildings.forEach((building, j) => {
        let largest = 0;
        for (let step = 0; step <= index; step += 6)
          largest = Math.max(largest, Math.hypot(building.swayX[step], building.swayZ[step]));
        placeLabel(
          buildingLabels[j],
          `${building.floors} kat, en çok ${Math.round(largest * 100)} cm`,
          new THREE.Vector3(
            building.x + blocks[1].position.x,
            building.height + 4.5 + building.group.position.y,
            building.z,
          ),
          136,
          -14,
        );
      });
      if (slip > 0.05)
        placeLabel(
          slipLabel,
          (params.slip * slip).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m',
          new THREE.Vector3(ROAD_X, groundHeight(ROAD_X, 0) + 2.4, 0),
          46,
          -20,
        );
      else slipLabel.style.display = 'none';
    },
  };
}
