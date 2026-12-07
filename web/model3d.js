import * as THREE from "./assets/vendor/three.module.js";
import { OrbitControls } from "./assets/vendor/OrbitControls.js";

const material = (color, roughness = 0.76, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

export function initRoomModel(stage) {
  const canvas = stage.querySelector("#house-model");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const homePosition = new THREE.Vector3(9.5, 7.2, 11.5);
  camera.position.copy(homePosition);

  scene.add(new THREE.HemisphereLight(0xfff9e8, 0x687367, 2.3));
  const keyLight = new THREE.DirectionalLight(0xffefd4, 3.2);
  keyLight.position.set(-5, 10, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xc5e2ed, 1.15);
  fillLight.position.set(6, 5, -4);
  scene.add(fillLight);

  const room = new THREE.Group();
  scene.add(room);

  const addBox = (parent, w, h, d, mat, x, y, z, cast = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const addSphere = (parent, rx, ry, rz, mat, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  let cableParent = room;
  const addCable = (points, color, radius = 0.022) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 7, false), material(color, 0.45));
    cable.castShadow = true;
    cableParent.add(cable);
    return cable;
  };

  const foam = material("#f5f3ec");
  const wallMat = material("#f8f6ef");
  const edgeMat = material("#d2cec3");
  const floorLight = "#f4f2eb";
  const floorDark = "#d4d4d0";
  const gold = material("#dda638");
  const goldDoor = material("#f6d77f");
  const goldSide = material("#c18a36");
  const trim = material("#bb8a3d", 0.54);
  const white = material("#fffef9");
  const chrome = material("#aebdc1", 0.3, 0.42);
  const black = material("#1e292b", 0.32, 0.12);
  const boardGreen = material("#214d45", 0.48);

  // White foam base with a small raised lip, matching the open-front maket.
  addBox(room, 10.2, 0.34, 7.55, foam, 0, 0.17, 0, false);
  addBox(room, 10.2, 0.12, 0.10, edgeMat, 0, 0.40, 3.71, false);

  // Checkerboard sheet on the floor, kept as real geometry and texture.
  const checkerCanvas = document.createElement("canvas");
  checkerCanvas.width = checkerCanvas.height = 256;
  const checkerContext = checkerCanvas.getContext("2d");
  const tile = 32;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      checkerContext.fillStyle = (row + col) % 2 === 0 ? floorLight : floorDark;
      checkerContext.fillRect(col * tile, row * tile, tile, tile);
    }
  }
  const checkerTexture = new THREE.CanvasTexture(checkerCanvas);
  checkerTexture.colorSpace = THREE.SRGBColorSpace;
  checkerTexture.wrapS = checkerTexture.wrapT = THREE.RepeatWrapping;
  checkerTexture.repeat.set(1.28, 0.9);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 7.15),
    new THREE.MeshStandardMaterial({ map: checkerTexture, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.35, 0);
  floor.receiveShadow = true;
  room.add(floor);

  // Single rear wall; the model remains open from the front and both sides.
  addBox(room, 9.55, 5.12, 0.22, wallMat, 0, 2.91, -3.57, false);
  addBox(room, 9.64, 0.12, 0.28, edgeMat, 0, 0.43, -3.53, false);

  // Upper yellow cabinets and the extractor hood.
  addBox(room, 5.18, 1.22, 0.92, gold, 0.18, 4.14, -3.00);
  for (let i = 0; i < 5; i += 1) {
    const x = -1.82 + i * 1.02;
    addBox(room, 0.94, 1.08, 0.045, goldDoor, x, 4.14, -2.515);
    addBox(room, 0.035, 0.42, 0.035, trim, x + 0.32, 4.15, -2.475);
  }
  // Light blue cupboard windows and shelves like the reference model.
  for (let i = 0; i < 2; i += 1) {
    addBox(room, 0.46, 0.43, 0.025, material("#c8e1e7", 0.35), -1.60 + i * 0.55, 4.26, -2.475, false);
  }
  addBox(room, 0.72, 0.78, 0.58, chrome, -3.31, 4.19, -3.02);
  addBox(room, 1.14, 0.22, 0.92, material("#9daeb3", 0.38), -3.31, 3.69, -2.79);
  addBox(room, 1.18, 0.07, 0.94, black, -3.31, 3.56, -2.77);

  // Lower counter, drawers, cabinet doors, sink and two stove rings.
  addBox(room, 4.95, 1.43, 1.05, goldSide, 0.02, 1.42, -3.00);
  addBox(room, 5.10, 0.16, 1.20, material("#e8edf0", 0.38, 0.08), 0.02, 2.22, -2.92);
  for (let i = 0; i < 4; i += 1) {
    const x = -1.78 + i * 1.18;
    addBox(room, 1.08, 1.28, 0.045, goldDoor, x, 1.42, -2.445);
    addBox(room, 0.48, 0.055, 0.045, trim, x, 1.86, -2.405);
    addBox(room, 0.48, 0.055, 0.045, trim, x, 1.48, -2.405);
    addBox(room, 0.045, 0.32, 0.045, trim, x + 0.40, 1.22, -2.405);
  }
  for (const x of [-1.62, -0.90]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.035, 32), black);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 2.32, -2.73);
    room.add(ring);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 30), chrome);
    innerRing.position.set(x, 2.35, -2.70);
    room.add(innerRing);
  }
  addBox(room, 0.56, 0.10, 0.38, material("#d9c382"), 0.55, 2.35, -2.68);

  // Tall refrigerator on the right side, with two doors and a blue display.
  const fridgeX = 3.78;
  const fridgeZ = -2.87;
  addBox(room, 1.46, 3.38, 1.40, material("#d6dfe1", 0.48), fridgeX, 2.03, fridgeZ);
  addBox(room, 1.35, 3.26, 0.055, material("#f6f8f6", 0.38), fridgeX, 2.04, fridgeZ + 0.728);
  addBox(room, 1.34, 0.035, 0.065, chrome, fridgeX, 2.82, fridgeZ + 0.765, false);
  addBox(room, 0.045, 0.50, 0.05, chrome, fridgeX + 0.53, 3.35, fridgeZ + 0.78);
  addBox(room, 0.045, 0.40, 0.05, chrome, fridgeX + 0.53, 2.42, fridgeZ + 0.78);
  addBox(room, 0.38, 0.28, 0.035, material("#267b9b", 0.35), fridgeX - 0.35, 3.35, fridgeZ + 0.78, false);
  addBox(room, 0.19, 0.07, 0.02, material("#96f0d2", 0.25, 0.12), fridgeX - 0.35, 3.36, fridgeZ + 0.81, false);

  // OLED on the rear wall near the fridge.
  addBox(room, 0.92, 0.70, 0.12, black, 4.14, 4.20, -3.38);
  addBox(room, 0.76, 0.52, 0.035, material("#103c37", 0.28), 4.14, 4.20, -3.30, false);
  for (let i = 0; i < 3; i += 1) {
    addBox(room, 0.55 - i * 0.08, 0.035, 0.018, material("#8de4cd", 0.3), 4.04, 4.34 - i * 0.14, -3.275, false);
  }

  // DHT22, flame and MQ-2 modules mounted on the wall.
  const sensorMarkers = {};
  const sensorSpecs = [
    { key: "temp", x: -4.03, color: "#f1f1e8", type: "dht" },
    { key: "flame", x: -3.31, color: "#34628a", type: "flame" },
    { key: "gas", x: -2.55, color: "#24708b", type: "mq" }
  ];
  for (const spec of sensorSpecs) {
    addBox(room, spec.type === "mq" ? 0.50 : 0.32, 0.82, 0.09, material(spec.color), spec.x, 2.92, -3.40);
    const faceColor = spec.type === "dht" ? "#f8f5e9" : spec.type === "flame" ? "#14243a" : "#87969b";
    addBox(room, spec.type === "mq" ? 0.37 : 0.22, 0.46, 0.035, material(faceColor), spec.x, 3.02, -3.345, false);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), material("#64b987", 0.26, 0.1));
    led.position.set(spec.x, 2.72, -3.30);
    room.add(led);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#5ea978", transparent: true, opacity: 0.18, depthWrite: false })
    );
    halo.position.copy(led.position);
    room.add(halo);
    sensorMarkers[spec.key] = { led, halo };
    if (spec.type === "mq") {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.15, 20), chrome);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(spec.x, 3.06, -3.28);
      room.add(cap);
    }
    if (spec.type === "flame") {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 12), black);
      eye.position.set(spec.x, 3.18, -3.29);
      room.add(eye);
    }
  }

  // Small produce and a plant pot on the upper cupboards.
  const potMat = material("#bd5b47");
  const leafMat = material("#52a34d", 0.62);
  addBox(room, 0.62, 0.05, 0.48, material("#cbb36d"), 0.63, 4.80, -2.98);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.37, 24), potMat);
  pot.position.set(0.63, 5.01, -2.97);
  room.add(pot);
  for (let i = 0; i < 5; i += 1) {
    addSphere(room, 0.10, 0.045, 0.08, leafMat, 0.50 + i * 0.07, 5.26 + (i % 2) * 0.03, -2.98);
  }

  // Dining table in front of the kitchen and three brown stools.
  const tableX = -1.42;
  const tableZ = -0.15;
  addBox(room, 2.30, 0.18, 1.62, white, tableX, 1.08, tableZ);
  const tableLegMat = material("#f7f4e9");
  for (const [dx, dz] of [[-0.90, -0.58], [0.90, -0.58], [-0.90, 0.58], [0.90, 0.58]]) {
    addBox(room, 0.15, 0.68, 0.15, tableLegMat, tableX + dx, 0.66, tableZ + dz);
  }
  const foodPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.06, 32), material("#f1d3b2"));
  foodPlate.position.set(tableX + 0.22, 1.20, tableZ - 0.05);
  foodPlate.castShadow = true;
  room.add(foodPlate);
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 32), material("#d9a77e"));
  plateRim.rotation.x = Math.PI / 2;
  plateRim.position.set(tableX + 0.22, 1.235, tableZ - 0.05);
  room.add(plateRim);
  for (const [i, offsetX] of [-0.02, 0.20, 0.42].entries()) {
    const x = tableX + offsetX;
    addSphere(room, 0.105, 0.10, 0.105, material(i === 1 ? "#e36a43" : "#cf553f"), x, 1.335, tableZ - 0.04 + (i % 2) * 0.09);
    addSphere(room, 0.09, 0.028, 0.04, leafMat, x, 1.425, tableZ - 0.04 + (i % 2) * 0.09);
  }

  const stoolMat = material("#704333");
  const stoolTopMat = material("#8a5b43");
  const addStool = (x, z) => {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.37, 0.22, 28), stoolMat);
    seat.position.set(x, 0.72, z);
    seat.castShadow = true;
    room.add(seat);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.05, 28), stoolTopMat);
    top.position.set(x, 0.855, z);
    room.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.30, 0.26, 24), stoolMat);
    leg.position.set(x, 0.48, z);
    room.add(leg);
  };
  // Four stools aligned in pairs at the same distance from the table.
  addStool(tableX - 0.61, tableZ - 1.22);
  addStool(tableX + 0.61, tableZ - 1.22);
  addStool(tableX - 0.61, tableZ + 1.22);
  addStool(tableX + 0.61, tableZ + 1.22);

  // Breadboard, ESP32 and buzzer sit at the base near the back of the maket.
  addBox(room, 2.70, 0.13, 1.15, material("#eae8de"), 2.20, 0.48, 1.85);
  addBox(room, 0.90, 0.16, 0.62, boardGreen, 2.10, 0.62, 1.77);
  addBox(room, 0.42, 0.25, 0.32, material("#73818a", 0.4, 0.35), 2.10, 0.82, 1.77);
  const buzzer = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.30, 0.34, 28), black);
  buzzer.position.set(3.18, 0.70, 2.03);
  room.add(buzzer);
  addSphere(room, 0.23, 0.045, 0.23, material("#111819"), 3.18, 0.88, 2.03);

  // Two small potted plants on the open floor edges.
  for (const [x, z, color] of [[4.45, 1.85, "#c85e46"], [-4.42, 2.25, "#c85e46"]]) {
    const plantPot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.40, 20), material(color));
    plantPot.position.set(x, 0.62, z);
    room.add(plantPot);
    for (let i = 0; i < 6; i += 1) {
      const leaf = addSphere(room, 0.09, 0.29, 0.075, leafMat, x + Math.sin(i) * 0.16, 1.03, z + Math.cos(i) * 0.12);
      leaf.rotation.z = (i - 2.5) * 0.17;
    }
  }

  // ESP32 and its breadboard are mounted on the outside/back of the foam wall,
  // like the real wiring visible in the reference photos.
  const rearCircuit = new THREE.Group();
  rearCircuit.scale.z = -1;
  room.add(rearCircuit);
  cableParent = rearCircuit;
  const rearZ = 3.705;
  const rearBoardMat = material("#1f5749", 0.5);
  addCable([[-4.0, 1.0, rearZ], [-3.2, 1.25, rearZ + 0.012], [-2.45, 1.15, rearZ + 0.012], [-1.85, 1.28, rearZ + 0.012]], "#d65745", 0.026);
  addCable([[-4.0, 1.08, rearZ + 0.025], [-3.0, 1.43, rearZ + 0.025], [-2.38, 1.36, rearZ + 0.025], [-1.78, 1.42, rearZ + 0.025]], "#e3b648", 0.022);
  addCable([[-4.0, 1.16, rearZ + 0.04], [-3.15, 0.98, rearZ + 0.04], [-2.52, 1.15, rearZ + 0.04], [-1.78, 1.18, rearZ + 0.04]], "#397ba2", 0.023);
  addCable([[-4.0, 1.24, rearZ + 0.055], [-3.2, 0.88, rearZ + 0.055], [-2.5, 1.02, rearZ + 0.055], [-1.78, 1.03, rearZ + 0.055]], "#df8742", 0.021);
  addCable([[-4.0, 1.32, rearZ + 0.07], [-3.2, 1.55, rearZ + 0.07], [-2.5, 1.48, rearZ + 0.07], [-1.78, 1.50, rearZ + 0.07]], "#8f70a4", 0.02);
  addBox(rearCircuit, 1.62, 0.16, 1.02, rearBoardMat, -1.05, 1.12, 3.79);
  addBox(rearCircuit, 0.74, 0.57, 0.12, material("#aeb9b7", 0.42, 0.4), -1.13, 1.17, 3.89);
  addBox(rearCircuit, 0.19, 0.33, 0.13, material("#253b3d", 0.34, 0.18), -1.72, 1.14, 3.88);
  addBox(rearCircuit, 0.30, 0.22, 0.21, chrome, -1.89, 1.12, 3.85);
  const boardLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), material("#70d68e", 0.24, 0.12));
  boardLed.position.set(-0.53, 1.22, 3.89);
  rearCircuit.add(boardLed);
  for (const y of [0.75, 1.49]) {
    for (let i = 0; i < 9; i += 1) {
      addBox(rearCircuit, 0.045, 0.12, 0.055, material("#c7a96b", 0.45, 0.18), -1.73 + i * 0.17, y, 3.88, false);
    }
  }
  // Breadboard with visible terminal strips and jumper connections.
  addBox(rearCircuit, 1.65, 0.11, 0.78, material("#eeeade"), 1.15, 0.94, 3.79);
  addBox(rearCircuit, 1.35, 0.035, 0.055, material("#c95e4b"), 1.15, 1.02, 3.87, false);
  addBox(rearCircuit, 1.35, 0.035, 0.055, material("#547caa"), 1.15, 0.86, 3.87, false);
  const holeMat = material("#68736b", 0.72);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 17; col += 1) {
      const hole = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), holeMat);
      hole.position.set(0.55 + col * 0.075, 0.94 + (row - 1) * 0.14, 3.858);
      rearCircuit.add(hole);
    }
  }
  addCable([[-0.24, 1.05, 3.91], [0.06, 1.25, 3.94], [0.38, 1.20, 3.92], [0.54, 1.06, 3.90]], "#dc5549", 0.027);
  addCable([[-0.24, 1.12, 3.92], [0.0, 1.35, 3.96], [0.39, 1.31, 3.94], [0.54, 1.13, 3.91]], "#e0b840", 0.023);
  addCable([[-0.24, 1.19, 3.93], [0.02, 1.47, 3.97], [0.40, 1.41, 3.95], [0.54, 1.20, 3.92]], "#3e83ad", 0.023);
  addCable([[1.97, 0.96, 3.88], [2.20, 1.10, 3.91], [2.40, 1.07, 3.91], [2.54, 0.96, 3.89]], "#6a9d71", 0.023);
  const rearBuzzer = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.28, 0.32, 24), black);
  rearBuzzer.rotation.x = Math.PI / 2;
  rearBuzzer.position.set(2.78, 1.02, 3.84);
  rearCircuit.add(rearBuzzer);
  addBox(rearCircuit, 0.48, 0.52, 0.10, material("#246180"), -3.95, 2.05, 3.73);
  addBox(rearCircuit, 0.32, 0.38, 0.05, material("#eeeae0"), -2.95, 2.05, 3.73);
  const rearSensorDome = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 16), chrome);
  rearSensorDome.scale.set(1, 1, 0.45);
  rearSensorDome.position.set(-3.95, 2.13, 3.82);
  rearCircuit.add(rearSensorDome);
  addCable([[-3.95, 1.78, 3.80], [-3.65, 1.46, 3.82], [-2.4, 1.40, 3.82], [-1.78, 1.30, 3.84]], "#47a078", 0.02);
  addCable([[-2.95, 1.84, 3.80], [-2.70, 1.58, 3.82], [-2.24, 1.53, 3.84], [-1.78, 1.38, 3.86]], "#cf8d3b", 0.02);

  cableParent = room;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.10, -0.15);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 8.5;
  controls.maxDistance = 19;
  controls.minPolarAngle = 0.22;
  controls.maxPolarAngle = 1.57;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.38;
  controls.update();
  controls.addEventListener("start", () => { controls.autoRotate = false; });
  controls.addEventListener("end", () => {
    window.setTimeout(() => { controls.autoRotate = true; }, 1300);
  });

  const resize = () => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();

  let animationId = 0;
  const render = () => {
    animationId = window.requestAnimationFrame(render);
    controls.update();
    renderer.render(scene, camera);
  };
  render();

  const setSensorStates = (states) => {
    for (const [key, state] of Object.entries(states)) {
      const marker = sensorMarkers[key];
      if (!marker) continue;
      const color = state === "danger" ? "#cb4e3d" : state === "warning" ? "#d69d39" : state === "offline" ? "#89918c" : "#58a878";
      marker.led.material.color.set(color);
      marker.halo.material.color.set(color);
      marker.halo.material.opacity = state === "danger" ? 0.42 : state === "warning" ? 0.30 : 0.15;
    }
  };

  return {
    rotateLeft: () => controls.rotateLeft(Math.PI / 10),
    rotateRight: () => controls.rotateLeft(-Math.PI / 10),
    reset: () => {
      camera.position.copy(homePosition);
      controls.target.set(0, 2.10, -0.15);
      controls.autoRotate = true;
      controls.update();
    },
    zoom: (factor) => {
      const direction = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      camera.position.copy(controls.target).add(direction);
      controls.update();
    },
    setSensorStates
  };
}
