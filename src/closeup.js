/* Fayın üstü: gerçek ölçekli 260 x 170 m'lik bir arazi parçası. 1 birim = 1 m. Yer temsilîdir, kayma miktarı ölçülmüş değerdir. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const kl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  yum = (t) => {
    t = kl(t);
    return t * t * t * (t * (6 * t - 15) + 10);
  };
const EN = 130,
  BOY = 85,
  DIP = 46,
  YOL = -14,
  SURE = 48,
  DT = 0.005,
  G = 9.81;
let toh = 7;
const rs = () => {
    toh = (toh * 16807) % 2147483647;
    return toh / 2147483647;
  },
  ar = (a, b) => a + (b - a) * rs();
const jag = (x) => 0.55 * Math.sin(x * 0.71) + 0.42 * Math.sin(x * 1.93 + 1.1) + 0.3 * Math.sin(x * 0.23 + 0.4);
const yer = (x, z) =>
  1.5 * Math.sin(x * 0.027 + 0.6) * Math.cos(z * 0.031) +
  0.8 * Math.sin(x * 0.061 + z * 0.043) +
  0.0016 * Math.max(0, -z - 20) ** 2;

export function createCloseup(cz, etiketKap, tel, az) {
  const sh = new THREE.Scene();
  sh.background = new THREE.Color(0x000000);
  sh.fog = new THREE.Fog(0x000000, 330, 760);
  const kam = new THREE.PerspectiveCamera(34, 1, 1, 1200),
    kon = new OrbitControls(kam, cz.domElement);
  Object.assign(kon, {
    enableDamping: true,
    dampingFactor: 0.07,
    minDistance: 14,
    maxDistance: 430,
    maxPolarAngle: 1.5,
    enabled: false,
  });
  const gun = new THREE.DirectionalLight(0xffd9ae, 3.3);
  gun.position.set(-150, 78, -46);
  gun.castShadow = true;
  gun.shadow.mapSize.setScalar(tel ? 1024 : 2048);
  gun.shadow.bias = -0.0006;
  gun.shadow.normalBias = 0.25;
  Object.assign(gun.shadow.camera, { left: -165, right: 165, top: 110, bottom: -110, near: 20, far: 420 });
  const on = new THREE.DirectionalLight(0xb9cbe6, 1.15);
  on.position.set(70, 34, 220);
  sh.add(on);
  sh.add(gun, new THREE.HemisphereLight(0xa9bfdc, 0x5a4a38, 2.1));
  const yak = [new THREE.Group(), new THREE.Group()];
  sh.add(...yak); // 0 kuzey (uzak), 1 güney (yakın)
  const taraf = (z) => yak[z < 0 ? 0 : 1];
  const S = (m, c = 1, r = 1) => {
    m.castShadow = !!c;
    m.receiveShadow = !!r;
    return m;
  };

  /* zemin dokusu: tarlalar, yol, çit gölgesi hepsi kırığın iki yanına kesintisiz çizilir */
  const PX = tel ? 7 : 12,
    tc = document.createElement('canvas');
  tc.width = 2 * EN * PX;
  tc.height = 2 * BOY * PX;
  const g = tc.getContext('2d');
  g.scale(PX, PX);
  g.translate(EN, BOY);
  g.fillStyle = '#77694a';
  g.fillRect(-EN, -BOY, 2 * EN, 2 * BOY);
  const tarla = (x, z, w, h, r1, r2, ac, ara) => {
    g.save();
    g.beginPath();
    g.rect(x, z, w, h);
    g.clip();
    g.fillStyle = r1;
    g.fillRect(x, z, w, h);
    g.translate(x + w / 2, z + h / 2);
    g.rotate(ac);
    g.fillStyle = r2;
    const L = w + h;
    for (let i = -L; i < L; i += ara) {
      g.globalAlpha = 0.55 + 0.35 * rs();
      g.fillRect(-L, i, 2 * L, ara * 0.45);
    }
    g.restore();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(60,54,26,.75)';
    g.lineWidth = 0.9;
    g.strokeRect(x, z, w, h);
  };
  tarla(-130, -85, 74, 62, '#8b7a55', '#736343', 1.45, 1.5);
  tarla(-52, -85, 30, 40, '#636c42', '#4f5834', 0.05, 1.2);
  tarla(-4, -85, 66, 70, '#a5946a', '#8b7a52', 1.52, 1.6);
  tarla(64, -85, 66, 58, '#59643c', '#48522f', 1.5, 2);
  tarla(-130, -20, 74, 58, '#94835c', '#7a6a48', 1.5, 1.6);
  tarla(-4, -13, 48, 52, '#636d43', '#4f5a35', 1.56, 1.8);
  tarla(-130, 40, 74, 45, '#5e6840', '#4b5531', 0.06, 1.7);
  tarla(-4, 41, 42, 44, '#8f7e5a', '#756546', 0.04, 1.5);
  for (let i = 0; i < (tel ? 9000 : 26000); i++) {
    const x = ar(-EN, EN),
      z = ar(-BOY, BOY),
      r = ar(0.1, 0.75);
    g.globalAlpha = ar(0.05, 0.2);
    g.fillStyle = rs() < 0.5 ? '#2e2a12' : '#c4ad70';
    g.beginPath();
    g.ellipse(x, z, r, r * 0.6, rs() * 3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#77694a';
  g.fillRect(44, 14, 84, 48);
  g.fillStyle = '#6b6e70';
  g.fillRect(48, 20, 72, 26);
  g.fillStyle = '#8b7a55';
  g.fillRect(YOL - 5.4, -BOY, 10.8, 2 * BOY);
  g.fillStyle = '#3a3b3d';
  g.fillRect(YOL - 3.7, -BOY, 7.4, 2 * BOY);
  g.fillStyle = '#d9d5c8';
  for (let z = -BOY; z < BOY; z += 6) g.fillRect(YOL - 0.11, z, 0.22, 3);
  g.fillRect(YOL - 3.4, -BOY, 0.14, 2 * BOY);
  g.fillRect(YOL + 3.26, -BOY, 0.14, 2 * BOY);
  g.fillStyle = '#3a3b3d';
  g.fillRect(YOL + 3, 30, 62, 5.4);
  const doku = new THREE.CanvasTexture(tc);
  doku.colorSpace = THREE.SRGBColorSpace;
  doku.anisotropy = 8;
  const kc = document.createElement('canvas');
  kc.width = 1024;
  kc.height = 256;
  {
    const k = kc.getContext('2d'),
      R = ['#4d3a22', '#6b5030', '#876a42', '#74624a', '#8f8064', '#6a6158', '#55504c', '#46444a'];
    let y = 0;
    R.forEach((r, i) => {
      const h = [9, 22, 34, 30, 44, 38, 44, 60][i];
      k.fillStyle = r;
      k.beginPath();
      k.moveTo(0, 256);
      for (let x = 0; x <= 1024; x += 8) k.lineTo(x, y + 4 * Math.sin(x * 0.012 + i) + 2 * Math.sin(x * 0.05 + i * 2));
      k.lineTo(1024, 256);
      k.fill();
      y += h;
    });
    for (let i = 0; i < 5200; i++) {
      k.globalAlpha = ar(0.06, 0.26);
      k.fillStyle = rs() < 0.5 ? '#1d1712' : '#b9a582';
      k.fillRect(rs() * 1024, rs() * 256, ar(1, 7), ar(1, 2.4));
    }
  }
  const kat = new THREE.CanvasTexture(kc);
  kat.colorSpace = THREE.SRGBColorSpace;
  kat.wrapS = THREE.RepeatWrapping;
  kat.anisotropy = 8;
  const fc = document.createElement('canvas');
  fc.width = 1024;
  fc.height = 256;
  {
    const k = fc.getContext('2d');
    k.drawImage(kc, 0, 0);
    k.globalAlpha = 0.42;
    k.fillStyle = '#b98a5e';
    k.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 900; i++) {
      k.globalAlpha = ar(0.05, 0.3);
      k.fillStyle = rs() < 0.45 ? '#2a1a10' : '#f0cfa4';
      k.fillRect(rs() * 1024 - 100, rs() * 256, ar(60, 420), ar(0.5, 1.8));
    }
  }
  const ft = new THREE.CanvasTexture(fc);
  ft.colorSpace = THREE.SRGBColorSpace;
  ft.wrapS = THREE.RepeatWrapping;
  ft.anisotropy = 8;
  const mf = new THREE.MeshStandardMaterial({
    map: ft,
    roughness: 0.62,
    side: THREE.DoubleSide,
    emissive: 0xff5a1e,
    emissiveIntensity: 0,
  });
  const mz = new THREE.MeshStandardMaterial({ map: doku, roughness: 1 }),
    zu = { uK: { value: 0 }, uD: { value: 5 }, uY: { value: 1 } },
    mk = new THREE.MeshStandardMaterial({ map: kat, roughness: 1, side: THREE.DoubleSide });
  /* yırtılma zeminin kendisinde: kabaran sırt, verev açılma çatlakları, sökülen toprak */
  const GUR = `float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gu(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gu(p)*.5+gu(p*2.1+5.)*.3+gu(p*4.7+11.)*.2;}
uniform float uK,uD,uY;
/* x: çatlak koyuluğu, y: kabarma, z: sökülme */
vec3 yirt(vec2 p,float f){float g=clamp(uD/5.,.7,1.35),b=abs(f)/g,yol=1.-smoothstep(3.5,3.9,abs(p.x+14.)),dg=fb(p*.55),z=smoothstep(2.9,.5,b+dg*2.2-.6)*mix(1.,.0,yol*smoothstep(.35,.8,b+dg*.5));
 float v=(p.x-uY*p.y)*.7071,w=v/2.7+(fb(p*.33)-.5)*1.1,no=floor(w),l=hs(vec2(no,3.)),en=(.05+.13*l)*uK*smoothstep(3.6*(.5+l*.7),.2,b)*step(b,3.9),ca=1.-smoothstep(en*.55,en+.015,abs(fract(w)-.5));ca*=step(.004,en);
 float an=1.-smoothstep(.10,.30,abs(f+(fb(vec2(p.x*.9,2.))-.5)*1.5)/max(g*uK,.05));
 float ka=exp(-b*b*.55)*(fb(vec2(p.x*.42,p.y*.8+9.))*1.5-.22)*.95*g;return vec3(max(ca,an),ka*(1.-.55*yol),z)*vec3(smoothstep(.05,.5,uK),uK,smoothstep(.1,.8,uK));}`;
  mz.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, zu);
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aF;varying float vF;varying vec2 vP;' + GUR)
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvF=aF;vP=position.xz;if(abs(aF)<7.){vec3 y=yirt(vP,aF);transformed.y+=y.y-y.x*.42*exp(-aF*aF*.12);}',
      );
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vF;varying vec2 vP;' + GUR)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 vec3 yr=vec3(0.);if(abs(vF)<7.){yr=yirt(vP,vF);float t=fb(vP*3.1),t2=gu(vP*11.);vec3 to=mix(vec3(.105,.068,.038),vec3(.27,.195,.12),t*.75+t2*.35);diffuseColor.rgb=mix(diffuseColor.rgb,to,yr.z*.96);diffuseColor.rgb*=mix(1.,.045,yr.x);}`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
 if(abs(vF)<7.&&uK>.01){vec3 dn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(dn,normal)<0.)dn=-dn;float e=.09;vec2 gr=vec2(fb((vP+vec2(e,0.))*2.6)-fb((vP-vec2(e,0.))*2.6),fb((vP+vec2(0.,e))*2.6)-fb((vP-vec2(0.,e))*2.6));normal=normalize(mix(normal,dn,clamp(yr.z+yr.y,0.,1.)*.75)+(viewMatrix*vec4(-gr.x,0.,-gr.y,0.)).xyz*yr.z*1.5);}`,
      );
  };
  for (const y of [0, 1]) {
    const nx = tel ? 180 : 460,
      nz = tel ? 40 : 64,
      p = [],
      u = [],
      id = [],
      af = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = -EN + (2 * EN * i) / nx,
          q = (j / nz) ** 2.1,
          z = y ? jag(x) + (BOY - jag(x)) * q : jag(x) - (BOY + jag(x)) * q;
        p.push(x, yer(x, z), z);
        af.push(z - jag(x));
        u.push((x + EN) / (2 * EN), 1 - (z + BOY) / (2 * BOY));
        if (i < nx && j < nz) {
          const a = j * (nx + 1) + i,
            b = a + 1,
            c = a + nx + 1,
            d = c + 1;
          y ? id.push(a, c, b, b, c, d) : id.push(a, b, c, b, d, c);
        }
      }
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    m.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    m.setAttribute('aF', new THREE.Float32BufferAttribute(af, 1));
    m.setIndex(id);
    m.computeVertexNormals();
    yak[y].add(S(new THREE.Mesh(m, mz), 0));
    const duvar = (f, n, mt = mk) => {
      const p = [],
        u = [],
        id = [];
      for (let i = 0; i <= n; i++) {
        const [x, z, s] = f(i / n);
        p.push(x, yer(x, z), z, x, -DIP, z);
        u.push(s / 95, 1, s / 95, 0);
        if (i) id.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
      }
      const m = new THREE.BufferGeometry();
      m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      m.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      m.setIndex(id);
      m.computeVertexNormals();
      yak[y].add(S(new THREE.Mesh(m, mt), 0));
    };
    const k = y ? 1 : -1;
    duvar((t) => [-EN + 2 * EN * t, k * BOY, 2 * EN * t], 90);
    duvar((t) => [-EN + 2 * EN * t, jag(-EN + 2 * EN * t), 2 * EN * t], 160, mf);
    for (const e of [-EN, EN]) duvar((t) => [e, jag(e) + (k * BOY - jag(e)) * t, BOY * t + 30], 30);
  }

  /* fay düzleminin blok uçlarındaki izi */
  const izU = { uA: { value: 0.4 }, uZ: { value: 0 } },
    iz = new THREE.Group();
  for (const x of [-EN - 0.12, EN + 0.12]) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, DIP, 1, 1).rotateY(Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: izU,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float uA,uZ;varying vec2 vU;${GUR.split('uniform')[0]}void main(){float x=(vU.x-.5)*5.+(fb(vec2(vU.y*9.,1.))-.5)*1.1,k=1.-smoothstep(.05,.17,abs(x)),h=exp(-x*x*2.4),n=.7+.3*sin(vU.y*22.-uZ*2.);gl_FragColor=vec4(vec3(1.,.66,.34)*k*(.5+uA)+vec3(1.,.28,.07)*h*uA*n,1.)*smoothstep(0.,.25,vU.y);}`,
      }),
    );
    m.position.set(x, yer(x, 0) - DIP / 2, jag(x));
    iz.add(m);
  }
  sh.add(iz);
  /* hareket okları */
  const okM = new THREE.MeshBasicMaterial({
      color: 0x9fe3f5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    }),
    okG = new THREE.Shape(
      [
        [-7, -0.45],
        [3.2, -0.45],
        [3.2, -1.7],
        [7, 0],
        [3.2, 1.7],
        [3.2, 0.45],
        [-7, 0.45],
      ].map((p) => new THREE.Vector2(...p)),
    ),
    oklar = [];
  for (const [y, z] of [
    [0, -13],
    [1, 13],
  ])
    for (const x of [-84, 14, 98]) {
      const g = new THREE.ShapeGeometry(okG).rotateX(-Math.PI / 2),
        m = new THREE.Mesh(g, okM);
      m.userData = { x, z, y };
      m.renderOrder = 3;
      yak[y].add(m);
      oklar.push(m);
    }
  /* çatlaklar ve kabaran toprak */
  const asM = new THREE.MeshStandardMaterial({ color: 0x3d3e40, roughness: 0.95, flatShading: true });
  const NK = tel ? 500 : 1700,
    kes = S(
      new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
        NK,
      ),
    ),
    kesV = Array.from({ length: NK }, () => {
      const z = (rs() + rs() + rs() - 1.5) * 2.1;
      return {
        x: ar(-EN + 1, EN - 1),
        z,
        b: (0.035 + 0.21 * rs() ** 3) * (rs() < 0.03 ? 1.7 : 1),
        r: rs() * 6,
        t: rs() * 0.35,
        k: rs() < 0.5 ? 0 : 1,
      };
    });
  sh.add(kes);
  for (let i = 0; i < NK; i++)
    kes.setColorAt(i, new THREE.Color().setHSL(0.08 + ar(-0.012, 0.012), 0.34, ar(0.13, 0.24)));

  const asf = Array.from({ length: tel ? 14 : 26 }, (_, i) => {
    const k = i % 2,
      g = new THREE.CylinderGeometry(1, 1, 0.16, 5 + (i % 3)),
      p = g.attributes.position;
    for (let q = 0; q < p.count; q++) {
      const a = Math.atan2(p.getZ(q), p.getX(q)),
        n = 0.72 + 0.34 * Math.sin(a * 2.3 + i * 1.7);
      p.setX(q, p.getX(q) * n);
      p.setZ(q, p.getZ(q) * n);
    }
    g.computeVertexNormals();
    const m = S(new THREE.Mesh(g, asM));
    m.userData = {
      x: YOL + ar(-3.5, 3.5),
      z: (k ? 1 : -1) * ar(0.1, 1.5),
      k,
      s: ar(0.35, 0.95),
      r: rs() * 6,
      e: ar(-0.5, 0.5),
      f: ar(-0.45, 0.45),
      t: rs() * 0.4,
    };
    sh.add(m);
    return m;
  });
  /* ağaçlar */
  const agac = [];
  for (let z = -78; z <= 80; z += 6.2)
    if (Math.abs(z) > 3) agac.push({ x: 42 + ar(-0.5, 0.5), z, h: ar(11, 15), t: 0 });
  for (let i = 0; i < 60; i++) {
    const x = ar(-126, 126),
      z = ar(-82, 82);
    if (Math.abs(z) < 7 || Math.abs(x - YOL) < 8 || (x > 40 && z > 6 && z < 66) || Math.abs(x - 42) < 5) continue;
    agac.push({ x, z, h: ar(4, 7.5), t: 1 });
  }
  const NA = agac.length,
    tacG = [new THREE.IcosahedronGeometry(1, 2), new THREE.IcosahedronGeometry(1, 2)];
  for (const q of tacG) {
    const p = q.attributes.position,
      v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n =
        1 + 0.17 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 8 + v.y * 3) + 0.1 * Math.sin(v.y * 15 + v.x * 11);
      p.setXYZ(i, v.x * n, v.y * n, v.z * n);
    }
    q.computeVertexNormals();
  }
  const tac = [0, 1].map((t) =>
    S(
      new THREE.InstancedMesh(
        tacG[t],
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
        agac.filter((a) => a.t === t).length,
      ),
    ),
  );
  const gov = S(
    new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.24, 1, 6).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 1 }),
      NA,
    ),
  );
  sh.add(...tac, gov);
  {
    const s = [0, 0];
    agac.forEach((a) => {
      a.i = s[a.t]++;
      tac[a.t].setColorAt(a.i, new THREE.Color().setHSL(a.t ? 0.2 : 0.23, a.t ? 0.3 : 0.36, ar(0.15, 0.24)));
    });
  }

  /* taş duvar: kırığı dik keser */
  const tas = [];
  for (let z = -82; z < 83; z += 1.15)
    for (let k = 0; k < 2; k++)
      tas.push({ x: -54 + ar(-0.12, 0.12), z: z + k * 0.5, y: 0.3 + k * 0.55, r: ar(-0.2, 0.2), s: ar(0.85, 1.12) });
  const duv = S(
    new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.75, 0.6, 1.12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
      tas.length,
    ),
  );
  tas.forEach((t, i) => duv.setColorAt(i, new THREE.Color().setHSL(0.09, 0.1, ar(0.36, 0.56))));
  sh.add(duv);

  /* elektrik hattı */
  const dir = [
    [-118, -66],
    [-86, -32],
    [-68, -9],
    [-40, 24],
    [-22, 58],
    [-8, 82],
  ].map(([x, z]) => {
    const q = new THREE.Group(),
      a = new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 1 });
    const d = S(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 10, 7).translate(0, 5, 0), a)),
      k = S(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18).translate(0, 9.3, 0), a));
    k.rotation.y = 0.8;
    q.add(d, k);
    q.position.set(x, yer(x, z), z);
    taraf(z).add(q);
    return { q, x, z, g: z < 0 ? 0 : 1 };
  });
  const TN = 14,
    tel_ = [-1.1, 0, 1.1].map(() => {
      const l = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: 0x8d8a84, transparent: true, opacity: 0.75 }),
      );
      l.geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array(((dir.length - 1) * TN + 1) * 3), 3),
      );
      l.frustumCulled = false;
      sh.add(l);
      return l;
    });

  /* yapılar */
  const cephe = (w, h, sut, renk) => {
    const a = document.createElement('canvas'),
      b = document.createElement('canvas');
    a.width = b.width = w;
    a.height = b.height = h;
    const p = a.getContext('2d'),
      e = b.getContext('2d');
    p.fillStyle = renk;
    p.fillRect(0, 0, w, h);
    e.fillStyle = '#000';
    e.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 90; i++) {
      p.globalAlpha = 0.08;
      p.fillStyle = rs() < 0.5 ? '#000' : '#fff';
      p.fillRect(rs() * w, rs() * h, 3, 3);
    }
    p.globalAlpha = 1;
    const q = w / sut;
    for (let i = 0; i < sut; i++) {
      const x = i * q + q * 0.24,
        W = q * 0.52;
      p.fillStyle = '#d8d0c2';
      p.fillRect(x - 3, h * 0.24 - 3, W + 6, h * 0.5 + 6);
      p.fillStyle = '#1c2730';
      p.fillRect(x, h * 0.24, W, h * 0.5);
      p.fillStyle = '#d8d0c2';
      p.fillRect(x + W / 2 - 1.5, h * 0.24, 3, h * 0.5);
      if (rs() < 0.58) {
        e.fillStyle = rs() < 0.7 ? '#ffc26b' : '#ffe2b0';
        e.fillRect(x, h * 0.24, W, h * 0.5);
      }
    }
    const m = new THREE.CanvasTexture(a),
      n = new THREE.CanvasTexture(b);
    m.colorSpace = n.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: m,
      emissiveMap: n,
      emissive: 0xffffff,
      emissiveIntensity: 1.3,
      roughness: 0.9,
    });
  };
  const isikli = [];
  const bina = (n, w, d, x, z, renk) => {
    const q = new THREE.Group(),
      kt = [],
      bt = new THREE.MeshStandardMaterial({ color: 0xb9b2a6, roughness: 1 });
    q.position.set(x, yer(x, z) - 0.2, z);
    for (let i = 0; i < n; i++) {
      const k = new THREE.Group(),
        a = cephe(384, 96, Math.round(w / 3), renk),
        b = cephe(256, 96, Math.round(d / 3), renk);
      isikli.push(a, b);
      k.add(
        S(new THREE.Mesh(new THREE.BoxGeometry(w, 3, d).translate(0, 1.5, 0), [b, b, bt, bt, a, a])),
        S(new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.26, d + 0.7).translate(0, 3, 0), bt)),
      );
      if (i) {
        for (const s of [-w / 4, w / 4])
          k.add(S(new THREE.Mesh(new THREE.BoxGeometry(w / 4.2, 0.95, 1.1).translate(s, 0.5, d / 2 + 0.55), bt)));
      }
      k.position.y = i * 3;
      q.add(k);
      kt.push(k);
    }
    const c = new THREE.Group();
    c.add(S(new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, 2.2, d * 0.3).translate(0, 1.2, 0), bt)));
    c.position.y = n * 3;
    q.add(c);
    kt.push(c);
    taraf(z).add(q);
    return { n, h: n * 3, q, kt, T: 0.1 * n, z, x, dx: null, dz: null, mx: 0 };
  };
  const B = [
    bina(2, 12, 10, 57, 34, '#a98f6d'),
    bina(5, 14, 12, 79, 33, '#8e9a9c'),
    bina(10, 15, 13, 104, 32, '#a5836e'),
  ];
  const cat_ = new THREE.MeshStandardMaterial({ color: 0x8a4027, roughness: 1, flatShading: true });
  const ev = (x, z, a, w = 9, d = 7) => {
    const q = new THREE.Group(),
      m = cephe(256, 96, 3, ['#c9b892', '#b7a78a', '#d3c8b2'][Math.floor(rs() * 3)]),
      m2 = cephe(256, 96, 2, '#bdae8e');
    isikli.push(m, m2);
    q.add(S(new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d).translate(0, 1.6, 0), [m2, m2, cat_, cat_, m, m])));
    const c = new THREE.BufferGeometry(),
      W = w / 2 + 0.6,
      D = d / 2 + 0.6,
      y = 3.1,
      h = 5.3;
    c.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          -W,
          y,
          D,
          W,
          y,
          D,
          W,
          h,
          0,
          -W,
          y,
          D,
          W,
          h,
          0,
          -W,
          h,
          0,
          W,
          y,
          -D,
          -W,
          y,
          -D,
          -W,
          h,
          0,
          W,
          y,
          -D,
          -W,
          h,
          0,
          W,
          h,
          0,
          -W,
          y,
          -D,
          -W,
          y,
          D,
          -W,
          h,
          0,
          W,
          y,
          D,
          W,
          y,
          -D,
          W,
          h,
          0,
        ],
        3,
      ),
    );
    c.computeVertexNormals();
    q.add(S(new THREE.Mesh(c, cat_)));
    q.position.set(x, yer(x, z) - 0.15, z);
    q.rotation.y = a;
    taraf(z).add(q);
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
  ].forEach((a) => ev(...a));
  const araba = (z, r, k) => {
    const q = new THREE.Group(),
      m = new THREE.MeshStandardMaterial({ color: r, roughness: 0.4, metalness: 0.3 }),
      c = new THREE.MeshStandardMaterial({ color: 0x12181d, roughness: 0.2 });
    q.add(
      S(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 4.4).translate(0, 0.75, 0), m)),
      S(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.3).translate(0, 1.4, -0.2), c)),
    );
    q.position.set(YOL + k * 1.8, yer(YOL, z) + 0.02, z);
    taraf(z).add(q);
  };
  araba(17, 0xb8bcc0, 1);
  araba(-26, 0x8c2f22, -1);
  araba(52, 0x32495e, -1);

  /* toz */
  const NT = tel ? 500 : 1500,
    tp = [],
    tr_ = [];
  for (let i = 0; i < NT; i++) {
    const x = ar(-EN, EN);
    tp.push(x, yer(x, 0), jag(x) + ar(-1, 1));
    tr_.push(rs(), rs(), rs());
  }
  const tz = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      uniforms: { uY: { value: -1 }, uB: { value: 600 }, uS: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 aR;uniform float uY,uB,uS;varying float vA;void main(){float y=uY-aR.x*3.2,o=6.+aR.y*9.;vec3 p=position;float k=1.-exp(-max(y,0.)*.55);p.y+=k*(1.5+aR.z*8.)*uS;p.z+=(aR.y-.5)*k*20.*uS;p.x+=k*(3.+aR.z*7.);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=y<=0.||y>o?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp((2.5+k*9.)*uB/-q.z,1.,220.);vA=smoothstep(0.,.5,y)*(1.-smoothstep(o*.35,o,y))*.115;}`,
      fragmentShader: `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(.72,.60,.46,vA*pow(1.-r,1.4));}`,
    }),
  );
  tz.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
  tz.geometry.setAttribute('aR', new THREE.Float32BufferAttribute(tr_, 3));
  tz.frustumCulled = false;
  tz.renderOrder = 9;
  sh.add(tz);

  /* ölçü çizgisi */
  const ol = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x9fe3f5, depthTest: false, transparent: true }),
  );
  ol.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  ol.frustumCulled = false;
  ol.renderOrder = 10;
  sh.add(ol);
  const et = (c = '') => {
      const s = document.createElement('span');
      s.className = c;
      s.style.display = 'none';
      etiketKap.append(s);
      return s;
    },
    eB = B.map(() => et()),
    eO = et('f');

  /* ---------- hareket: 48 saniyeyi önceden hesapla, böylece ileri geri sarılabilir ---------- */
  const n = Math.round(SURE / DT) + 1;
  let P = {},
    t = 0,
    uc = null,
    W = 1,
    H = 1,
    sars = !az;
  const u = [0, 1, 2].map(() => new Float32Array(n)),
    a = [0, 1].map(() => new Float32Array(n)),
    agD = [0, 1].map(() => new Float32Array(n)),
    kay = new Float32Array(n),
    iv = new Float32Array(n);
  B.forEach((b) => {
    b.dx = new Float32Array(n);
    b.dz = new Float32Array(n);
  });
  function salin(iv, T, z, c) {
    const w = (2 * Math.PI) / T;
    let x = 0,
      v = 0;
    for (let i = 0; i < n; i++) {
      v += (-iv[i] - 2 * z * w * v - w * w * x) * DT;
      x += v * DT;
      c[i] = x;
    }
  }
  function hesap(o, zemin) {
    toh = 20011;
    P = { ...o, zemin, tP: o.d / 6, tS: o.d / 3.5, tF: o.d / 3, Tr: Math.max(2.2, o.D / 1.5) };
    const y = zemin === 'yumusak',
      f0 = y ? 0.55 : 1.3,
      f1 = y ? 2.1 : 6.5,
      pg = (y ? 0.62 : 0.42) * G,
      NS = 26;
    const dal = [0, 1, 2].map((k) =>
      Array.from({ length: NS }, (_, i) => {
        const f = k === 2 ? ar(4, 11) : f0 * (f1 / f0) ** ((i + rs()) / NS);
        return [f * 2 * Math.PI, rs() * 6.283, k === 2 ? 1 : (y ? 1 : Math.sqrt(1 / f)) * ar(0.6, 1.3)];
      }),
    );
    const zS = (s) =>
        s < P.tS
          ? 0
          : Math.min(1, (s - P.tS) / 1.4) * (s < P.tF + P.Tr + 2 ? 1 : Math.exp(-(s - P.tF - P.Tr - 2) / 6.5)),
      zP = (s) => (s < P.tP ? 0 : Math.min(1, (s - P.tP) / 0.5) * Math.exp(-(s - P.tP) / Math.max(5, P.tS - P.tP + 3)));
    let mA = 0,
      mU = 0;
    for (let i = 0; i < n; i++) {
      const s = i * DT,
        e = zS(s),
        p = zP(s);
      for (const k of [0, 1]) {
        let A = 0,
          U = 0;
        for (const [w, f, g] of dal[k]) {
          const q = g * Math.sin(w * s + f);
          A += q;
          U -= q / (w * w);
        }
        a[k][i] = A * e;
        u[k][i] = U * e;
        mA = Math.max(mA, Math.abs(A * e));
        mU = Math.max(mU, Math.abs(U * e));
      }
      let V = 0;
      for (const [w, f] of dal[2]) V += Math.sin(w * s + f);
      u[2][i] = (V / 5) * (p * 0.055 + e * 0.05);
      iv[i] = (V / 9) * p * 0.22;
      kay[i] = yum((s - P.tF) / P.Tr);
    }
    const UG = y ? 0.34 : 0.2;
    for (let i = 0; i < n; i++) {
      for (const k of [0, 1]) {
        a[k][i] *= pg / mA;
        u[k][i] *= (UG / mU) * (k ? 0.75 : 1);
      }
      iv[i] = iv[i] + a[0][i] / pg;
    }
    B.forEach((b) => {
      salin(a[0], b.T, 0.05, b.dx);
      salin(a[1], b.T * 0.95, 0.05, b.dz);
      let m = 0;
      for (let i = 0; i < n; i++) m = Math.max(m, Math.hypot(b.dx[i], b.dz[i]));
      b.mx = m;
    });
    salin(a[0], 0.8, 0.07, agD[0]);
    salin(a[1], 0.8, 0.07, agD[1]);
  }
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    V = new THREE.Vector3(),
    SC = new THREE.Vector3();
  function kur() {
    const i = kl(Math.floor(t / DT), 0, n - 1),
      k = kay[i],
      D = P.D,
      yn = P.yon,
      s = sars ? 1 : 0,
      ux = u[0][i] * s,
      uz = u[1][i] * s,
      uy = u[2][i] * s;
    yak[0].position.set(((yn * D) / 2) * k + ux, uy, uz);
    yak[1].position.set(((-yn * D) / 2) * k + ux, uy, uz);
    const X = [yak[0].position.x, yak[1].position.x];
    iz.position.set(ux, uy, uz);
    const par = Math.exp(-(((t - P.tF - P.Tr * 0.4) / 2.4) ** 2));
    izU.uA.value = 0.28 + 1.1 * par;
    izU.uZ.value = t;
    iz.children.forEach((m, q) => {
      m.position.x = (q ? 1 : -1) * (EN + 0.18 + (D / 2) * k);
    });
    mf.emissiveIntensity = 0.05 + 0.5 * par;
    zu.uK.value = k;
    zu.uD.value = D;
    zu.uY.value = yn;
    okM.opacity = 0.85 * kl(k * 3) * (t < P.tF + P.Tr + 9 ? 1 : Math.max(0.35, 1 - (t - P.tF - P.Tr - 9) / 4));
    for (const m of oklar) {
      const q = m.userData,
        d = (q.y ? -1 : 1) * yn;
      m.position.set(q.x, yer(q.x, q.z) + 0.35, q.z);
      m.scale.set(d * (0.55 + 0.45 * k), 1, 1);
      m.visible = k > 0.01;
    }
    for (const m of asf) {
      const q = m.userData,
        g = kl((k - q.t * 0.5) / 0.6);
      m.visible = g > 0;
      m.position.set(q.x + (q.k ? X[1] : X[0]), yer(YOL, 0) + 0.05 + g * 0.2 * (1 + q.s) + uy, jag(YOL) + q.z + uz);
      m.rotation.set(q.e * g, q.r + q.f * g, q.f * g);
      m.scale.setScalar(q.s);
    }
    agac.forEach((o, j) => {
      const g = o.z < 0 ? 0 : 1,
        e = o.t ? 0.5 : 1;
      E.set(kl(((agD[1][i] * 2.2) / o.h) * e, -0.2, 0.2) * s, 0, kl(((-agD[0][i] * 2.2) / o.h) * e, -0.2, 0.2) * s);
      Q.setFromEuler(E);
      V.set(o.x + X[g], yer(o.x, o.z) + uy - 0.1, o.z + uz);
      const kok = V.clone();
      M.compose(V, Q, SC.set(1, o.h * 0.5, 1));
      gov.setMatrixAt(j, M);
      V.set(0, o.t ? o.h * 0.62 : o.h * 0.56, 0)
        .applyQuaternion(Q)
        .add(kok);
      M.compose(V, Q, o.t ? SC.set(o.h * 0.42, o.h * 0.38, o.h * 0.42) : SC.set(o.h * 0.105, o.h * 0.47, o.h * 0.105));
      tac[o.t].setMatrixAt(o.i, M);
    });
    gov.instanceMatrix.needsUpdate = tac[0].instanceMatrix.needsUpdate = tac[1].instanceMatrix.needsUpdate = true;
    tas.forEach((o, j) => {
      const y = Math.abs(o.z) < 2.4 ? k : 0;
      E.set(y * o.r * 3, o.r * (1 + 3 * y), y * o.r * 4);
      Q.setFromEuler(E);
      const g = o.z < 0 ? 0 : 1;
      V.set(o.x + X[g] + y * o.r * 5, yer(o.x, o.z) + o.y + uy - y * o.y * 0.5, o.z + uz);
      M.compose(V, Q, SC.setScalar(o.s));
      duv.setMatrixAt(j, M);
    });
    duv.instanceMatrix.needsUpdate = true;
    kesV.forEach((o, j) => {
      const b = o.b * kl((k - o.t) / (1 - o.t)) * kl(D / 5, 0.7, 1.25);
      E.set(o.r, o.r * 2 + k * 2 * (o.k ? 1 : -1), o.r * 0.5);
      Q.setFromEuler(E);
      const x = o.x + X[o.k] - ux;
      V.set(
        x + ux,
        yer(o.x, 0) + b * 0.4 + uy + k * 0.34 * Math.exp(-o.z * o.z * 0.5) * (0.5 + 0.5 * Math.sin(o.x * 1.3)),
        jag(o.x) + o.z * (0.4 + 0.6 * k) + uz,
      );
      M.compose(V, Q, SC.set(b * 1.25, b * 0.8, b));
      kes.setMatrixAt(j, M);
    });
    kes.instanceMatrix.needsUpdate = true;
    kes.visible = k > 0.01;
    for (const b of B)
      b.kt.forEach((q, j) => {
        const f = (j / b.n) ** 1.2;
        q.position.x = kl(b.dx[i] * 2.4, -b.h * 0.06, b.h * 0.06) * f * s;
        q.position.z = kl(b.dz[i] * 2.4, -b.h * 0.06, b.h * 0.06) * f * s;
      });
    tel_.forEach((l, k3) => {
      const p = l.geometry.attributes.position,
        o = (k3 - 1) * 1.15;
      let w = 0;
      for (let j = 0; j < dir.length - 1; j++) {
        const A = dir[j],
          C = dir[j + 1];
        for (let m = j ? 1 : 0; m <= TN; m++) {
          const f = m / TN,
            sg = 4 * f * (1 - f);
          p.setXYZ(
            w++,
            (A.x + X[A.g]) * (1 - f) + (C.x + X[C.g]) * f + o * 0.7 + sg * agD[0][i] * 3 * s,
            yer(A.x, A.z) * (1 - f) + yer(C.x, C.z) * f + 9.4 - sg * 1.9 + uy,
            A.z * (1 - f) + C.z * f - o * 0.7 + uz + sg * agD[1][i] * 3 * s,
          );
        }
      }
      p.needsUpdate = true;
    });
    const sn = t - P.tS,
      is =
        sn < 0
          ? 1
          : sn < 2.6
            ? Math.sin(t * 37) * Math.sin(t * 13) > -0.15
              ? 1
              : 0.12
            : Math.max(0, 1 - (sn - 2.6) * 4);
    for (const m of isikli) m.emissiveIntensity = 1.3 * is;
    tz.material.uniforms.uY.value = t - P.tF;
    tz.material.uniforms.uS.value = kl(P.D / 5, 0.6, 1.3);
    const a0 = YOL + X[0],
      a1 = YOL + X[1],
      y0 = yer(YOL, 0) + 1.1;
    ol.visible = k > 0.05;
    ol.geometry.attributes.position.array.set([
      a0,
      y0,
      -0.2,
      a1,
      y0,
      -0.2,
      a0,
      y0 - 1,
      -3.4,
      a0,
      y0 + 0.7,
      -0.2,
      a1,
      y0 - 1,
      3.4,
      a1,
      y0 + 0.7,
      -0.2,
    ]);
    ol.geometry.attributes.position.needsUpdate = true;
    return { i, k };
  }
  const GOR = {
    genel: [
      [-6, -12, 4],
      [-92, 92, 232],
    ],
    iz: [
      [YOL + 2, -1, -1],
      [YOL - 13, 12, 25],
    ],
    bina: [
      [72, 11, 22],
      [26, 27, 124],
    ],
    kesit: [
      [EN - 10, -15, 0],
      [EN + 92, 20, 58],
    ],
  };
  function bak(ad, sure = 1.8) {
    const [h, p] = GOR[ad],
      o = kam.aspect,
      d = Math.max(1, (ad === 'genel' ? 1.55 : 1.25) / o),
      hd = new THREE.Vector3(...h),
      hp = new THREE.Vector3(...p).sub(hd).multiplyScalar(d).add(hd);
    if (ad === 'kesit') hp.z *= P.yon || 1;
    if (o < 1 && ad === 'genel') hd.x = hp.x = 6;
    if (o > 1 && ad !== 'genel') {
      const s = ad === 'iz' ? -3.5 : ad === 'kesit' ? 0 : -16;
      hd.x += s;
      hp.x += s;
    }
    if (az || !sure) {
      kam.position.copy(hp);
      kon.target.copy(hd);
      uc = null;
    } else uc = { t: 0, s: sure, p0: kam.position.clone(), h0: kon.target.clone(), hp, hd };
  }
  cz.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons && Math.hypot(e.movementX, e.movementY) > 2) uc = null;
  });
  cz.domElement.addEventListener('wheel', () => (uc = null), { passive: true });
  const yaz = (s, m, v, w = 90, dy = 0) => {
    V.copy(v).project(kam);
    const x = ((V.x + 1) / 2) * W - w / 2,
      y = ((1 - V.y) / 2) * H + dy,
      g = V.z < 1 && x > (W > 700 ? 320 : 4) && x < W - w && y > (W > 700 ? 70 : 262) && y < H - 40;
    s.style.display = g ? '' : 'none';
    if (g) {
      if (s.textContent !== m) s.textContent = m;
      s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  };
  return {
    SURE,
    get t() {
      return t;
    },
    set t(v) {
      t = kl(v, 0, SURE);
    },
    get P() {
      return P;
    },
    get B() {
      return B;
    },
    iv,
    ac(o, zemin) {
      hesap(o, zemin);
      t = 0;
      kon.enabled = true;
    },
    zemin(z) {
      hesap(P, z);
    },
    bak,
    sars(v) {
      sars = v;
    },
    yaklas(k) {
      const v = kam.position.clone().sub(kon.target).multiplyScalar(k).clampLength(15, 425);
      uc = {
        t: 0,
        s: 0.5,
        p0: kam.position.clone(),
        h0: kon.target.clone(),
        hp: v.add(kon.target),
        hd: kon.target.clone(),
      };
    },
    kapat() {
      kon.enabled = false;
      for (const s of [...eB, eO]) s.style.display = 'none';
    },
    boyut(w, h) {
      W = w;
      H = h;
      kam.aspect = w / h;
      kam.updateProjectionMatrix();
      tz.material.uniforms.uB.value = (h * cz.getPixelRatio()) / (2 * Math.tan((kam.fov * Math.PI) / 360));
    },
    kayma: () => P.D * kay[kl(Math.floor(t / DT), 0, n - 1)],
    ciz(s) {
      const { i, k } = kur();
      if (uc) {
        uc.t += s / uc.s;
        const q = uc.t < 0.5 ? 4 * uc.t ** 3 : 1 - (2 - 2 * kl(uc.t)) ** 3 / 2;
        kam.position.lerpVectors(uc.p0, uc.hp, kl(q));
        kon.target.lerpVectors(uc.h0, uc.hd, kl(q));
        if (uc.t >= 1) uc = null;
      }
      kon.update();
      const cs = cz.outputColorSpace,
        tm = cz.toneMapping;
      cz.outputColorSpace = THREE.SRGBColorSpace;
      cz.toneMapping = THREE.ACESFilmicToneMapping;
      cz.toneMappingExposure = 1.12;
      cz.shadowMap.enabled = true;
      cz.shadowMap.type = THREE.PCFSoftShadowMap;
      cz.render(sh, kam);
      cz.outputColorSpace = cs;
      cz.toneMapping = tm;
      B.forEach((b, j) => {
        let m = 0;
        for (let q = 0; q <= i; q += 6) m = Math.max(m, Math.hypot(b.dx[q], b.dz[q]));
        yaz(
          eB[j],
          `${b.n} kat, en çok ${Math.round(m * 100)} cm`,
          new THREE.Vector3(b.x + yak[1].position.x, b.h + 4.5 + b.q.position.y, b.z),
          136,
          -14,
        );
      });
      if (k > 0.05)
        yaz(
          eO,
          (P.D * k).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m',
          new THREE.Vector3(YOL, yer(YOL, 0) + 2.4, 0),
          46,
          -20,
        );
      else eO.style.display = 'none';
    },
  };
}
