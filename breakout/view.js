import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = new URL('./assets/afterglow.glb', import.meta.url).href;
const UNIT = 50;
const PALETTE = ['#ff778d', '#ffb56e', '#f3e47b', '#c7f77d', '#72ddd3', '#84baff'];
const PICKUP_COLORS = ['#d0fc75', '#ff92cc', '#80dbe9', '#ffce7c'];

/** A render-only view: detailed imported meshes never own arcade collision. */
export class ArcadeView {
  constructor(canvas, reduced) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = .95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#080f18');
    this.camera = new THREE.OrthographicCamera(-10, 10, 8, -8, .1, 100);
    this.camera.position.set(0, 30, 19);
    this.camera.lookAt(0, 0, 0);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, .04);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = .35;
    room.dispose(); pmrem.dispose();
    const key = new THREE.DirectionalLight('#f1fff3', 1.9);
    key.position.set(-7, 18, -9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -20;
    key.shadow.camera.right = key.shadow.camera.top = 20;
    key.shadow.camera.near = .5; key.shadow.camera.far = 60;
    key.shadow.bias = -.0003; key.shadow.normalBias = .03;
    this.scene.add(key);
    const fill = new THREE.DirectionalLight('#7dbeff', .85);
    fill.position.set(9, 9, 4); this.scene.add(fill);
    const rim = new THREE.DirectionalLight('#ffc994', .9);
    rim.position.set(-10, 6, 10); this.scene.add(rim);
    this.scene.add(new THREE.HemisphereLight('#b6dfe9', '#101522', .3));
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.point = new THREE.Vector3();
    this.playPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.22);
    this.ballObjects = []; this.dropObjects = [];
    this.ready = false;
    this.frames = [];
    this.lastFrame = 0;
    this.metrics = {};
  }

  async load() {
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
    this.library = gltf.scene;
    this.library.traverse(child => {
      if (!child.isMesh) return;
      const m = child.material;
      m.side = THREE.FrontSide;
      if (m.name.startsWith('Floor')) { m.color.set('#152330'); m.metalness = .2; m.roughness = .7; }
      if (m.name.startsWith('Hull')) m.color.set('#233641');
      if (m.name.startsWith('Alloy')) m.color.set('#657b86');
      if (m.name === 'Signal') m.emissiveIntensity = 1.15;
    });
    this.library.updateMatrixWorld(true);
    this.arena = this.model('Arena'); this.world.add(this.arena);
    this.paddle = this.model('Paddle', true); this.world.add(this.paddle);
    this.brickBatches = ['BrickStandard', 'BrickSplit', 'BrickArmored'].map(name => {
      const source = this.library.getObjectByName(name);
      if (!source) throw new Error(`Missing Blender model: ${name}`);
      const parts = [];
      source.traverse(child => {
        if (!child.isMesh) return;
        const mat = child.material.clone();
        const tinted = /Signal|Ivory/.test(mat.name);
        if (tinted) mat.color.set(mat.name.startsWith('Ivory') ? '#a8b6b9' : '#ffffff');
        if (mat.name === 'Signal') {
          mat.emissive.set('#ffffff'); mat.emissiveIntensity = .8;
          // Three's base color supports instance tint; carry it to emission too.
          mat.onBeforeCompile = shader => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
              '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor;\n#endif');
          };
          mat.customProgramCacheKey = () => 'afterglow-instance-emission';
        }
        const mesh = new THREE.InstancedMesh(child.geometry, mat, 60);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.count = 0; mesh.castShadow = true; mesh.receiveShadow = true;
        // Dynamic layouts can exceed the initial instance bounds after resize.
        mesh.frustumCulled = false;
        this.world.add(mesh); parts.push({ mesh, tinted });
      });
      return parts;
    });
    const shard = new THREE.TetrahedronGeometry(.055);
    const sparkMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .25, metalness: .6, emissive: '#253737' });
    this.sparks = new THREE.InstancedMesh(shard, sparkMat, 450);
    this.sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparks.frustumCulled = false; this.sparks.count = 0; this.world.add(this.sparks);
    this.trail = new THREE.InstancedMesh(new THREE.SphereGeometry(.15, 8, 6),
      new THREE.MeshBasicMaterial({ color: '#79ffe2', transparent: true, opacity: .18, depthWrite: false }), 96);
    this.trail.frustumCulled = false; this.trail.count = 0; this.world.add(this.trail);
    this.shield = new THREE.Mesh(new THREE.BoxGeometry(1, .045, .055),
      new THREE.MeshStandardMaterial({ color: '#ffce7c', emissive: '#ffb453', emissiveIntensity: 2 }));
    this.world.add(this.shield);
    this.rings = [];
    const ringGeometry = new THREE.RingGeometry(.8, 1, 40);
    ringGeometry.rotateX(-Math.PI / 2);
    for (let i = 0; i < 20; i++) {
      const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      ring.visible = false; this.world.add(ring); this.rings.push(ring);
    }
    this.ready = true;
  }

  model(name, tint = false) {
    const source = this.library.getObjectByName(name);
    if (!source) throw new Error(`Missing Blender model: ${name}`);
    const obj = source.clone(true);
    obj.position.set(0, 0, 0);
    obj.traverse(child => {
      if (!child.isMesh) return;
      child.castShadow = name !== 'Arena'; child.receiveShadow = true;
      if (tint && child.material.name === 'Signal') child.material = child.material.clone();
    });
    return obj;
  }

  resize(W, H) {
    this.W = W; this.H = H;
    const { width, height } = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(devicePixelRatio || 1, width < 600 ? 1.5 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max((W / UNIT + 1.7) / aspect / 2, H / UNIT * .845 / 2 + 1.1);
    this.camera.left = -halfHeight * aspect; this.camera.right = halfHeight * aspect;
    this.camera.top = halfHeight; this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
    if (this.arena) this.arena.scale.set(W / 900, 1, H / 720);
  }

  /** Ray/plane mapping remains correct with the tilted camera and letterboxing. */
  pointerX(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    this.raycaster.ray.intersectPlane(this.playPlane, this.point);
    return this.point.x * UNIT + this.W / 2;
  }

  screenPoint(x, y, height = .22) {
    const rect = this.canvas.getBoundingClientRect();
    this.point.set((x - this.W / 2) / UNIT, height, (y - this.H / 2) / UNIT).project(this.camera);
    return { x: rect.left + (this.point.x + 1) * rect.width / 2, y: rect.top + (1 - this.point.y) * rect.height / 2 };
  }

  place(obj, x, y, height) {
    obj.position.set((x - this.W / 2) / UNIT, height, (y - this.H / 2) / UNIT);
  }

  render(g, timestamp) {
    if (!this.ready) return;
    const { W, H, bricks, balls, paddle, drops, particles, rings, wide, slow, shield, elapsed, state } = g;
    const active = state === 'playing' || state === 'ready';
    this.world.position.x = this.reduced ? 0 : Math.sin(elapsed * 97) * g.shake / UNIT * .12;
    this.place(this.paddle, paddle.x, paddle.y + 7, .015);
    this.paddle.scale.x = paddle.w / UNIT / 2.56;
    this.paddle.scale.z = .45;
    this.paddle.traverse(child => {
      if (child.isMesh && child.material.name === 'Signal') {
        child.material.color.set(wide ? '#d0fc75' : '#73edcd');
        child.material.emissive.copy(child.material.color);
      }
    });
    for (let variant = 0; variant < 3; variant++) {
      const list = bricks.filter(b => b.hp > 0 && (b.max > 1 ? 2 : ((b.col + b.row) % 3 === 0 ? 1 : 0)) === variant);
      for (const { mesh, tinted } of this.brickBatches[variant]) {
        mesh.count = list.length;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          this.place(this.dummy, b.x + b.w / 2, b.y + b.h / 2, 0);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.set(b.w / UNIT, 1, b.h / UNIT);
          this.dummy.updateMatrix(); mesh.setMatrixAt(i, this.dummy.matrix);
          this.color.set(tinted ? (b.flash > 0 ? '#ffffff' : PALETTE[b.row]) : '#ffffff');
          if (tinted && b.max > 1 && b.hp === 1) this.color.multiplyScalar(.55);
          mesh.setColorAt(i, this.color);
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
    while (this.ballObjects.length < balls.length) {
      const obj = this.model('Ball'); this.ballObjects.push(obj); this.world.add(obj);
    }
    let ti = 0;
    for (let i = 0; i < this.ballObjects.length; i++) {
      const obj = this.ballObjects[i], b = balls[i]; obj.visible = !!b;
      if (!b) continue;
      this.place(obj, b.x, b.y, .21);
      obj.rotation.set(b.y * .015, 0, b.x * .015);
      if (active && !this.reduced) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 16) b.trail.shift();
      }
      for (let j = 0; j < b.trail.length && ti < 96 && !this.reduced; j++) {
        const t = b.trail[j];
        this.place(this.dummy, t.x, t.y, .2);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar((j + 1) / b.trail.length * .8);
        this.dummy.updateMatrix(); this.trail.setMatrixAt(ti++, this.dummy.matrix);
      }
    }
    this.trail.count = ti; this.trail.instanceMatrix.needsUpdate = true;
    this.trail.material.color.set(slow ? '#80caff' : '#79ffe2');
    // Reuse a bounded pool per type: restart and collection never leak meshes.
    for (const obj of this.dropObjects) obj.visible = false;
    const used = new Set();
    for (const d of drops) {
      let obj = this.dropObjects.find(o => o.userData.type === d.type && !used.has(o));
      if (!obj) {
        obj = this.model(['PickupWide', 'PickupMulti', 'PickupSlow', 'PickupShield'][d.type], true);
        obj.userData.type = d.type; this.world.add(obj); this.dropObjects.push(obj);
        obj.traverse(child => {
          if (child.isMesh && child.material.name === 'Signal') {
            child.material.color.set(PICKUP_COLORS[d.type]); child.material.emissive.copy(child.material.color);
          }
        });
      }
      used.add(obj); obj.visible = true;
      this.place(obj, d.x, d.y, .38 + (this.reduced ? 0 : Math.sin(d.spin * 2) * .07));
      obj.rotation.y = this.reduced ? 0 : d.spin;
      obj.scale.setScalar(1.05);
    }
    this.sparks.count = particles.length;
    particles.forEach((p, i) => {
      this.place(this.dummy, p.x, p.y, .1 + Math.sin(Math.min(1, (p.max - p.life) / p.max) * Math.PI) * .6);
      this.dummy.rotation.set(p.life * 7, p.x, p.y);
      this.dummy.scale.setScalar(p.size * .35 * Math.min(1, p.life * 4));
      this.dummy.updateMatrix(); this.sparks.setMatrixAt(i, this.dummy.matrix);
      this.color.set(p.color); this.sparks.setColorAt(i, this.color);
    });
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
    this.rings.forEach((obj, i) => {
      const r = rings[i]; obj.visible = !!r;
      if (!r) return;
      this.place(obj, r.x, r.y, .055); obj.scale.setScalar(r.r / UNIT);
      obj.material.color.set(r.color); obj.material.opacity = r.life * 1.7;
    });
    this.shield.visible = shield;
    this.place(this.shield, W / 2, H - 24, .13);
    this.shield.scale.x = (W - 36) / UNIT;
    this.renderer.render(this.scene, this.camera);
    if (this.lastFrame) {
      this.frames.push(timestamp - this.lastFrame);
      if (this.frames.length > 120) this.frames.shift();
    }
    this.lastFrame = timestamp;
    this.metrics = { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures,
      dpr: this.dpr, frameMs: this.frames.reduce((a, b) => a + b, 0) / (this.frames.length || 1),
      postProcessing: 'none', shadowMap: '1024 PCF soft', importedModel: 'afterglow.glb',
      pooledBalls: this.ballObjects.length, pooledPickups: this.dropObjects.length };
  }

  pixels() {
    // Called immediately after render by a debug-only inspector. WebGL's default
    // drawing buffer is otherwise discarded; don't enable preserveDrawingBuffer.
    const gl = this.renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const sample = new Uint8Array(4), colors = new Set();
    for (let y = 0; y < h; y += Math.max(1, Math.floor(h / 24))) {
      for (let x = 0; x < w; x += Math.max(1, Math.floor(w / 24))) {
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
        colors.add(`${sample[0]},${sample[1]},${sample[2]}`);
      }
    }
    return { width: w, height: h, colors: colors.size };
  }
}
