import { createMouth } from './speech-mouth.js?v=20261217-visemes';
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const MODEL = new URL('./ade-c61c579.glb', import.meta.url).href;
const EXPRESSIONS = new URL('./expressions/expressions.json', import.meta.url).href;
const MODE_POSES = { idle: 'idle', listen: 'listening', think: 'thinking', talk: 'speaking' };
const ACTION_POSES = { hello: 'greeting', think: 'thinking', complete: 'completed' };
const IDLE_ACTIONS = ['think', 'turn', 'spin'];
const IDLE_POSES = ['idleGlance', 'idleTilt', 'idleLift', 'idleSmile'];
const REACTIONS = { surprised: .58, concerned: 1.14, encouraging: .96, textReply: .78 };
const SMOOTH = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

export class HomeAdeAvatar {
  constructor(host, media) {
    this.host = host;
    this.media = media;
    this.mode = 'idle';
    this.paused = true;
    this.visible = true;
    this.time = 0;
    this.drafting = false;
    this.modeAt = 0;
    this.idleActionIndex = 0;
    this.nextIdleIsAction = true;
    this.idleAt = 8 + Math.random() * 7;
    this.speech = { level: 0, at: 0 };
    this.frame = 0;
    this.last = 0;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, .05, 16);
    this.camera.position.set(0, 1.17, 4.55);
    this.camera.lookAt(0, 1.17, 0);
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    host.append(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xfff6ee, 0xe7dec9, 2.30));
    for (const [color, intensity, position] of [
      [0xffe2c9, 1.45, [-3, 4.4, 3.1]],
      [0xeaf2ff, .48, [2.5, 2.9, 3]],
      [0xfff2e7, .9, [0, 1.6, 5]],
      [0xffffff, .30, [0, .35, 3.5]],
      [0xffddb0, .72, [1.5, 3.8, -2]],
    ]) {
      const light = new THREE.DirectionalLight(color, intensity);
      light.position.set(...position);
      this.scene.add(light);
    }

    this.wake = () => {
      if (document.hidden) this.last = 0;
      else this.schedule();
    };
    document.addEventListener('visibilitychange', this.wake);
    this.media.addEventListener('change', this.wake);
    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
      this.schedule();
    });
    this.resizeObserver.observe(host);
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.last = 0;
      this.schedule();
    });
    this.visibilityObserver.observe(host);
    this.ready = this.load();
  }

  async load() {
    const [result, profiles] = await Promise.all([
      new GLTFLoader().loadAsync(MODEL),
      fetch(EXPRESSIONS).then((response) => {
        if (!response.ok) throw new Error('Ade expression profiles could not load');
        return response.json();
      }),
    ]);
    this.poses = new Map(profiles.map((profile) => [profile.id, profile]));
    this.faceWeights = [...new Set(profiles.flatMap((profile) => Object.keys(profile.weights)))];
    this.modelAttach(result);
    this.renderFace(performance.now(), 1);
    this.resize();
    this.renderer.render(this.scene, this.camera);
  }

  modelAttach(result) {
    this.model = result.scene;
    blendAdeProfile(THREE, this.model);
    this.poseMouth = createMouth(this.model);
    this.scene.add(this.model);
    this.head = this.model.getObjectByName('Head_expression_pivot');
    this.torso = this.model.getObjectByName('Upper_body_balance');
    this.faceChannels = [];
    this.model.traverse((node) => {
      if (!node.morphTargetDictionary) return;
      for (const name of this.faceWeights) {
        const index = node.morphTargetDictionary[name];
        if (index !== undefined) this.faceChannels.push({ name, index, node });
      }
    });
    const dance = result.animations.find((clip) => clip.name === 'RowingDance');
    if (!this.head || !this.torso || !dance) throw new Error('Ade model is missing its animation nodes');
    this.mixer = new THREE.AnimationMixer(this.model);
    this.clips = new Map([
      ['hello', this.mixer.clipAction(THREE.AnimationUtils.subclip(dance, 'HomeHello', 1, 68, 30))],
      ['spin', this.mixer.clipAction(THREE.AnimationUtils.subclip(dance, 'HomeSpin', 796, 915, 30))],
    ]);
  }

  resize() {
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setState(mode) {
    const next = ['listen', 'talk', 'think', 'idle'].includes(mode) ? mode : 'idle';
    const changed = next !== this.mode;
    if (changed && this.mode === 'talk') {
      for (const { name, index, node } of this.faceChannels || []) {
        if (name === 'smileOpen') node.morphTargetInfluences[index] = 0;
      }
    }
    this.mode = next;
    if (changed) {
      this.modeAt = this.time;
      this.expressionCue = null;
      this.resetIdleTimer();
      if (next !== 'idle') this.finishAction();
    }
    this.schedule();
  }

  resetIdleTimer() {
    this.idleAt = this.time + 8 + Math.random() * 7;
  }

  setDrafting(drafting) {
    if (this.drafting === drafting) return;
    this.drafting = drafting;
    if (drafting && this.active?.automatic) this.finishAction();
    if (drafting && IDLE_POSES.includes(this.expressionCue?.id)) this.expressionCue = null;
    this.resetIdleTimer();
  }

  react(id) {
    if (!Object.prototype.hasOwnProperty.call(REACTIONS, id) || !this.poses?.has(id)) return false;
    if (this.paused || this.media.matches || document.hidden || !this.visible ||
        this.mode !== (id === 'textReply' ? 'idle' : 'think')) return false;
    this.expressionCue = { id, elapsed: 0, duration: REACTIONS[id] };
    this.resetIdleTimer();
    this.schedule();
    return true;
  }

  advanceCue(dt) {
    if (this.expressionCue) {
      this.expressionCue.elapsed += Math.min(dt, .10);
      if (this.expressionCue.elapsed >= this.expressionCue.duration) this.expressionCue = null;
    }
    if (this.mode !== 'idle' || this.drafting || this.active || this.expressionCue || this.time < this.idleAt) return;
    // Share one idle timer with the facial cues so motions never overlap.
    if (this.nextIdleIsAction && this.playAction(IDLE_ACTIONS[this.idleActionIndex])) {
      this.active.automatic = true;
      this.idleActionIndex = (this.idleActionIndex + 1) % IDLE_ACTIONS.length;
      this.nextIdleIsAction = false;
      return;
    }
    this.nextIdleIsAction = true;
    const choices = IDLE_POSES.filter((id) => id !== this.lastIdlePose);
    const id = choices[Math.floor(Math.random() * choices.length)];
    this.lastIdlePose = id;
    this.expressionCue = { id, elapsed: 0, duration: 1.18 };
    this.resetIdleTimer();
  }

  speechFrame(now) {
    if (this.mode !== 'talk') return { open: 0, spread: 0 };
    if (!this.chatFrame?.isConnected) this.chatFrame = document.querySelector('#adeHomeChat iframe');
    try {
      const sample = this.chatFrame?.contentWindow?.adeSpeechFrame?.();
      if (sample) return sample;
    } catch { /* Cross-origin embeds use the validated message channel. */ }
    return { open: now - this.speech.at < 120 ? this.speech.level : 0, spread: 0 };
  }

  setSpeechLevel(level) {
    this.speech = { level: Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0, at: performance.now() };
    this.schedule();
  }

  setPaused(paused) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.expressionCue = null;
      this.resetIdleTimer();
    }
    this.last = 0;
    this.schedule();
  }

  greet() {
    return this.playAction('hello');
  }

  playAction(name) {
    const durations = { think: 2.0, turn: 2.05, complete: 1.35 };
    const playback = this.clips?.get(name);
    if (this.paused || this.media.matches || this.mode !== 'idle' || this.active ||
        !this.model || (!playback && !durations[name])) return false;
    const duration = playback?.getClip().duration ?? durations[name];
    this.expressionCue = null;
    this.resetIdleTimer();
    this.active = { name, elapsed: 0, duration, playback };
    playback?.reset().setLoop(THREE.LoopOnce, 1).setEffectiveWeight(0).play();
    if (playback) playback.clampWhenFinished = true;
    this.host.dataset.motionState = name;
    this.schedule();
    return true;
  }

  finishAction() {
    if (!this.active) return;
    this.active.playback?.stop();
    this.active = null;
    this.model.rotation.y = 0;
    this.head.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    delete this.host.dataset.motionState;
    this.host.dispatchEvent(new Event('ade-action-finished'));
  }

  renderFace(now, blend) {
    const baseId = (this.active && ACTION_POSES[this.active.name]) || MODE_POSES[this.mode];
    const base = this.poses.get(baseId);
    const cue = this.expressionCue;
    const pose = cue ? this.poses.get(cue.id) : base;
    const elapsed = cue?.elapsed ?? 0;
    const envelope = cue ? SMOOTH(elapsed / .14) * SMOOTH((cue.duration - elapsed) / .21) : 1;
    const blink = Math.max(0, 1 - Math.abs((this.time % 4.8) - 4.55) / .11);
    const speech = this.speechFrame(now);
    this.poseMouth?.(this.mode === 'talk', speech);
    for (const { name, index, node } of this.faceChannels) {
      const baseWeight = base.weights[name] ?? 0;
      let target = baseWeight + ((pose.weights[name] ?? 0) - baseWeight) * envelope;
      if (name === 'blink') target = Math.max(target, blink);
      if (name === 'smileOpen' && this.mode === 'talk') {
        node.morphTargetInfluences[index] = speech.open;
        continue;
      }
      if (name === 'smile' && this.mode === 'talk') target = .27 + speech.open * .26 + speech.spread * .42;
      const values = node.morphTargetInfluences;
      values[index] += (target - values[index]) * blend;
    }
    if (!this.active?.playback) {
      const [pitch, yaw, roll] = base.head.map((value, index) => value + (pose.head[index] - value) * envelope);
      let nod = 0;
      if (this.active?.name === 'complete') nod = .14 * Math.sin(Math.PI * Math.min(this.active.elapsed / this.active.duration, 1)) ** 2;
      if (cue && ['concerned', 'encouraging', 'textReply'].includes(cue.id)) nod = .10 * envelope;
      if (this.mode === 'listen') {
        const listeningElapsed = this.time - this.modeAt;
        nod += .075 * SMOOTH((listeningElapsed - .75) / .18) * SMOOTH((1.33 - listeningElapsed) / .22);
      }
      this.head.rotation.x += (pitch + nod - this.head.rotation.x) * blend;
      this.head.rotation.y += (yaw - this.head.rotation.y) * blend;
      this.head.rotation.z += (roll - this.head.rotation.z) * blend;
      const torsoPitch = base.torsoPitch + (pose.torsoPitch - base.torsoPitch) * envelope + Math.sin(this.time * 1.9) * .006;
      this.torso.rotation.x += (torsoPitch - this.torso.rotation.x) * blend;
    }
    this.host.dataset.expressionState = cue?.id || baseId;
  }

  schedule() {
    if (!this.model || this.frame || document.hidden || !this.visible) return;
    this.frame = requestAnimationFrame((now) => this.tick(now));
  }

  tick(now) {
    this.frame = 0;
    const moving = !this.paused && !this.media.matches && !document.hidden && this.visible;
    if (moving && this.mode !== 'talk' && this.last && now - this.last < 31) {
      this.schedule();
      return;
    }
    if (moving) {
      const dt = this.last ? (now - this.last) / 1000 : 0;
      this.last = now;
      this.time += dt;
      if (this.active) {
        const action = this.active;
        action.elapsed += dt;
        const elapsed = action.elapsed;
        const weight = SMOOTH(elapsed / .30) * SMOOTH((action.duration - elapsed) / .38);
        if (action.playback) {
          action.playback.setEffectiveWeight(weight);
          this.mixer.update(dt);
        } else if (action.name === 'turn') {
          this.model.rotation.y = 1.42 * Math.sin(Math.PI * Math.min(1, elapsed / action.duration)) ** 2;
        }
        if (elapsed >= action.duration) this.finishAction();
      }
      this.advanceCue(dt);
      this.renderFace(now, 1 - Math.exp(-dt * 14));
    } else this.last = 0;
    this.renderer.render(this.scene, this.camera);
    if (moving) this.schedule();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.visibilityObserver.disconnect();
    document.removeEventListener('visibilitychange', this.wake);
    this.media.removeEventListener('change', this.wake);
    this.mixer?.stopAllAction();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function blendAdeProfile(T, root) {
  const face = root.getObjectByName('Soft_tapered_face');
  const head = root.getObjectByName('Head_expression_pivot');
  if (!face || !head || head.getObjectByName('Temple_sweep')) return;
  // The rear UV island samples a single unlit texel. Continue the front
  // projection across the seam and fade only the fill in head-local depth.
  if (face.material.emissiveMap) {
    const { position, uv } = face.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (uv.getY(i) > .95) uv.setXY(i, .42 + .52 * position.getX(i), .3125 - .395 * position.getY(i));
    }
    uv.needsUpdate = true;
    face.material.onBeforeCompile = shader => {
      shader.vertexShader = 'varying float faceDepth;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nfaceDepth = position.z;');
      shader.fragmentShader = 'varying float faceDepth;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(vec3(1.0,0.723,0.63), diffuseColor.rgb, smoothstep(-0.115,0.10,faceDepth));').replace(
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= smoothstep(-0.115, 0.145, faceDepth);');
    };
  }
  // Sweep overlapping tapered locks around the skull, above the ear.
  root.updateMatrixWorld(true);
  const local = head.matrixWorld.clone().invert().multiply(root.matrixWorld);
  const material = root.getObjectByName('Reference_layered_hair').material;
  for (const side of [-1, 1]) {
    const vertices = [], colors = [], indices = [];
    for (let layer = 0; layer < 5; layer++) {
      const start = vertices.length / 3;
      for (let i = 0; i <= 48; i++) {
        const t = i / 48, arc = Math.sin(Math.PI * t);
        const z = .197 - .432 * t;
        const y = 1.692 + layer * .039 + .017 * Math.cos(6 * t + layer * .8) - .035 * t;
        const x = .308 - 1.05 * z * z + .009 * Math.sin(layer * .9);
        for (let j = 0; j < 24; j++) {
          const angle = j * Math.PI / 12;
          const radius = Math.pow(Math.max(.0001, arc), .62);
          vertices.push(side * (x + .051 * radius * Math.cos(angle)), y + .064 * radius * Math.sin(angle), z);
          const shade = .76 + .15 * Math.cos(6 * angle + 2 * t) + .09 * Math.sin(14 * t + layer);
          colors.push(.115 * shade, .033 * shade, .016 * shade);
          if (!i) continue;
          const a = start + i * 24 + j, b = start + i * 24 + (j + 1) % 24;
          if (side > 0) indices.push(a-24,a,b,b,b-24,a-24);
          else indices.push(a-24,b,a,a-24,b-24,b);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const lock = new T.Mesh(geo.applyMatrix4(local), material);
    lock.name = 'Temple_sweep';
    head.add(lock);
  }
}
