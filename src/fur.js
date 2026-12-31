// 털: 같은 곡면을 여러 겹 띄워 올리고, 겹마다 가닥만 남기고 지운다
import * as THREE from 'three';
export const furs = [];
let sharedTime = { value: 0 };
export const furTime = sharedTime, furCut = { value: .04 }; // 이보다 옅은 가닥 가장자리는 그리지 않는다. 겹쳐 그릴 때는 절반이 기준
// 털 겹 수를 바꾼다. k = 1이면 처음 그대로
export function furLayers(k) { for (const f of furs) { const a = f.geometry.attributes.aLayer, n = Math.max(6, Math.round(a.count * k)); for (let j = 0; j < n; j++) a.array[j] = 1 - j / (n - 1); a.needsUpdate = true; f.geometry.instanceCount = n; } }
export function fur(geo, { length = .06, density = 78, map = null, lenMap = null, color = '#fff', layers = 26, droop = .5, tipGlow = null, vertexColors = false }) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const L = new Float32Array(layers); for (let i = 0; i < layers; i++) L[i] = 1 - i / (layers - 1); // 바깥 겹부터 그려야 가려질 안쪽을 계산하지 않는다
  g.setAttribute('aLayer', new THREE.InstancedBufferAttribute(L, 1)); g.instanceCount = layers;
  const m = new THREE.MeshStandardMaterial({ map, color, roughness: .7, vertexColors, alphaToCoverage: true, envMapIntensity: .8 });
  const U = { uLen: { value: length }, uDen: { value: density }, uDroop: { value: droop }, uTime: sharedTime, uCut: furCut, uLenMap: { value: lenMap }, uGlow: { value: new THREE.Color(tipGlow ?? '#000') } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aLayer; attribute vec2 fuv; attribute vec3 comb; attribute float grow; uniform float uLen,uDroop,uTime; varying float vL; varying vec2 vF; varying float vGrow; varying float vRim;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; vL=aLayer; vF=fuv; vGrow=grow;
      float hh=aLayer*uLen; vec3 cd=comb; cd.x+=sin(uTime*1.3+position.y*5.+position.x*3.)*.12;
      transformed+=normalize(normal)*hh*(1.-aLayer*uDroop*.35)+cd*hh*aLayer*uDroop;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vRim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz))),2.2);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uDen,uCut; uniform sampler2D uLenMap; uniform vec3 uGlow; varying float vL; varying vec2 vF; varying float vGrow; varying float vRim;
      float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} `)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float ln=vGrow; ${lenMap ? 'ln*=texture2D(uLenMap,vMapUv).r;' : ''}
      vec2 fg=vF*uDen; fg+=vec2(sin(fg.y*.35),cos(fg.x*.31))*.35; vec2 fi=floor(fg); float r1=h1(fi),r2=h1(fi+7.7),r3=h1(fi+3.1);
      vec2 fc=fract(fg)-.5-(vec2(r2,r3)-.5)*.5; float hl=max(ln*(.5+.5*r1),.001); float al=1.;
      if(vL>.001){ if(vL>hl) discard; float rad=.56*pow(1.-vL/hl,.7)+.05; float d=length(fc); float w=fwidth(d)+.001; al=1.-smoothstep(rad-w,rad+w,d); if(al<uCut) discard; if(uCut>.1) al=1.; }
      float clump=h1(floor(vF*uDen*.16)); diffuseColor.rgb*=mix(.58,1.2,pow(clamp(vL/max(ln,.05),0.,1.),.75))*(.9+.18*r2)*(.93+.12*clump); if(ln<.05) diffuseColor.rgb*=1.5; diffuseColor.a*=al;`)
      .replace('#include <opaque_fragment>', `outgoingLight*=1.+vRim*vL*1.1; outgoingLight+=uGlow*vL*vL; 
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fur' + !!lenMap;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.U = U; mesh.userData.layers = layers; furs.push(mesh);
  const skin = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); skin.castShadow = true;
  const o = new THREE.Group(); o.add(mesh, skin); return o;
}
