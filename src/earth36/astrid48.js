import {AnimationMixer, Group, LoopOnce} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

const labels = {
  Idle:'Покой', Walk:'Шаг', Run:'Бег', Attack:'Удар', Block:'Защита', Skill:'Навык', Victory:'Победа'
};
export const astridPortrait = 'assets/astrid-48.webp';

// Free the GLB's GPU resources, including shared atlas textures and joint data.
function releaseAstrid(root) {
  const resources = new Set(), images = new Set();
  root.traverse(obj => {
    if (obj.geometry) resources.add(obj.geometry);
    if (obj.skeleton) resources.add(obj.skeleton);
    for (const m of [obj.material].flat()) if (m) {
      resources.add(m);
      for (const value of Object.values(m)) if (value?.isTexture) {
        resources.add(value);
        if (value.image?.close) images.add(value.image);
      }
    }
  });
  resources.forEach(r => r.dispose());
  images.forEach(im => im.close());
}

// The lightweight version is self contained. The detailed model loads its
// three lossless 4K maps relative to its own directory, only on request.
export async function loadAstrid(hd, signal) {
  const path = hd ? 'assets/astrid-48-hd/Astrid.glb' : 'assets/astrid-48.glb';
  const url = new URL(path, document.baseURI);
  const response = await fetch(url, {signal, cache:'force-cache'});
  if (!response.ok) throw Error('Astrid ' + response.status);
  const bytes = await response.arrayBuffer();
  const {scene, animations} = await new GLTFLoader().parseAsync(bytes, new URL('.',url).href);
  const clips = new Map(animations.map(clip => [clip.name, clip]));
  if (!Object.keys(labels).every(name => clips.get(name)?.duration > 0)) {
    releaseAstrid(scene);
    throw Error('Incomplete Astrid animation set');
  }
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = false;
    if (obj.isSkinnedMesh) obj.frustumCulled = false;
  });
  const root = new Group();
  root.add(scene);
  root.scale.setScalar(2.04); // GLB is in metres. The hall uses a ~3.8 unit tall figure.
  const mixer = new AnimationMixer(scene);
  const select = document.createElement('select');
  select.className = 'astridClips';
  select.setAttribute('aria-label', 'Анимация Астрид');
  for (const [key, label] of Object.entries(labels)) select.add(new Option(label, key));
  let previous = null, cycle = 'Idle', last = 0;
  function play(name) {
    const loop = name === 'Idle' || name === 'Walk' || name === 'Run';
    if (loop) cycle = name;
    const action = mixer.clipAction(clips.get(name));
    if (previous && action !== previous) previous.fadeOut(.14);
    action.reset();
    if (!loop) {
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    if (previous && action !== previous) action.fadeIn(.14);
    action.play();
    previous = action;
    select.value = name;
  }
  mixer.addEventListener('finished', e => { if (e.action === previous) play(cycle) });
  return {
    root, select, play, hd, get cycle(){ return cycle },
    step(t) {
      const dt = last ? Math.min(.1, Math.max(0, t - last)) : 0;
      last = t;
      mixer.update(dt);
    },
    dispose() {
      select.remove();
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      releaseAstrid(scene);
    }
  };
}
