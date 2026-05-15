import * as THREE from "./vendor/three.module.js";

const viewport = document.querySelector("#three-viewport");
const networkStatus = document.querySelector("#network-status");
const sceneStatus = document.querySelector("#scene-status");
const snapshotStatus = document.querySelector("#snapshot-status");
const targetStatus = document.querySelector("#target-status");

const accountId = getAccountId();
const accessCode = localStorage.getItem("eddaheim.accessCode") || "";
const unitMeshes = new Map();
const gridMeshes = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const clickPoint = new THREE.Vector3();
let socket = null;
let snapshot = null;
let selfId = null;
let selfState = null;
let moveTarget = null;
let selectedTargetId = null;
let cameraTarget = new THREE.Vector3(10, 0, 10);
let orbitYaw = Math.PI / 4;
let orbitPitch = Math.PI / 4.5;
let orbitDistance = 24;
let dragging = false;
let pointerMoved = false;
let lastPointer = { x: 0, y: 0 };

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.shadowMap.enabled = true;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#111719");
scene.fog = new THREE.Fog("#111719", 24, 48);

const camera = new THREE.PerspectiveCamera(38, viewport.clientWidth / viewport.clientHeight, 0.1, 120);

const hemi = new THREE.HemisphereLight("#d8edff", "#1b2429", 1.8);
scene.add(hemi);

const sun = new THREE.DirectionalLight("#fff1c9", 2.2);
sun.position.set(12, 18, 8);
sun.castShadow = true;
scene.add(sun);

const mapGroup = new THREE.Group();
const unitGroup = new THREE.Group();
scene.add(mapGroup, unitGroup);

buildMap(window.GameData.maps?.[0] || { width: 20, height: 20 });
resetCamera();
connect();
animate();

window.addEventListener("resize", resize);
window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "r") resetCamera();
});

renderer.domElement.addEventListener("pointerdown", (event) => {
  dragging = true;
  pointerMoved = false;
  lastPointer = { x: event.clientX, y: event.clientY };
  renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  const dx = event.clientX - lastPointer.x;
  const dy = event.clientY - lastPointer.y;
  if (Math.hypot(dx, dy) > 2) pointerMoved = true;
  lastPointer = { x: event.clientX, y: event.clientY };
  orbitYaw -= dx * 0.006;
  orbitPitch = clamp(orbitPitch + dy * 0.004, 0.35, 1.15);
});

renderer.domElement.addEventListener("pointerup", (event) => {
  dragging = false;
  renderer.domElement.releasePointerCapture(event.pointerId);
  if (!pointerMoved) handleSceneClick(event);
});

renderer.domElement.addEventListener("wheel", (event) => {
  event.preventDefault();
  orbitDistance = clamp(orbitDistance + event.deltaY * 0.018, 12, 42);
}, { passive: false });

function connect() {
  if (!("WebSocket" in window)) {
    networkStatus.textContent = "WebSocket unavailable.";
    return;
  }
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  socket = new WebSocket(`${protocol}//${location.host}/ws`);
  networkStatus.textContent = "Connecting to room...";

  socket.addEventListener("open", () => {
    networkStatus.textContent = "Connected.";
    send({
      type: "join",
      accountId,
      accessCode,
      name: "ThreePilot",
      faction: "Human",
      job: "Swordsman",
    });
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "welcome") selfId = message.id;
    if (message.type !== "snapshot") return;
    snapshot = message;
    renderSnapshot(message);
  });

  socket.addEventListener("close", () => {
    networkStatus.textContent = "Disconnected.";
  });

  socket.addEventListener("error", () => {
    networkStatus.textContent = "Connection error.";
  });
}

function renderSnapshot(message) {
  const players = message.players || [];
  const monsters = message.world?.monsters || [];
  const visibleMonsters = monsters.filter((monster) => !monster.dead);
  const entities = [
    ...players.map((player) => ({ ...player, kind: "player" })),
    ...visibleMonsters.map((monster) => ({ ...monster, kind: "monster" })),
  ];
  const aliveIds = new Set(entities.map((entity) => entity.id));

  for (const entity of entities) {
    const mesh = unitMeshes.get(entity.id) || createUnitMesh(entity);
    unitMeshes.set(entity.id, mesh);
    mesh.userData.entity = entity;
    mesh.userData.target.set(entity.x, 0, entity.y);
    mesh.material.color.set(entityColor(entity));
    mesh.scale.setScalar(entity.boss ? 1.7 : entity.kind === "monster" ? 1.05 : 1.15);
  }

  for (const [id, mesh] of unitMeshes.entries()) {
    if (aliveIds.has(id)) continue;
    unitGroup.remove(mesh);
    unitMeshes.delete(id);
  }

  const self = players.find((player) => player.accountId === accountId) || players[0];
  if (self) {
    selfId = self.id || selfId;
    if (!selfState) moveTarget = { x: self.x, y: self.y };
    selfState = self;
    cameraTarget.lerp(new THREE.Vector3(self.x, 0, self.y), 0.08);
  }
  refreshTargetPanel();
  snapshotStatus.textContent = `${players.length} player(s), ${visibleMonsters.length} monster(s), ${message.world?.structures?.length || 0} structure(s).`;
  sceneStatus.textContent = "Rendering server snapshot.";
}

function createUnitMesh(entity) {
  const geometry = entity.kind === "monster"
    ? new THREE.ConeGeometry(0.38, 1.15, 8)
    : new THREE.CapsuleGeometry(0.32, 0.72, 5, 10);
  const material = new THREE.MeshStandardMaterial({
    color: entityColor(entity),
    roughness: 0.78,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.set(entity.x, 0, entity.y);
  mesh.userData.target = mesh.position.clone();
  unitGroup.add(mesh);
  return mesh;
}

function buildMap(map) {
  clearMap();
  const width = map.width || 20;
  const height = map.height || 20;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ color: "#18332b", roughness: 0.92 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(width / 2, -0.02, height / 2);
  ground.receiveShadow = true;
  mapGroup.add(ground);
  gridMeshes.push(ground);

  const grid = new THREE.GridHelper(width, width, "#31564b", "#213c35");
  grid.position.set(width / 2, 0.01, height / 2);
  mapGroup.add(grid);
  gridMeshes.push(grid);

  for (const zone of window.GameData.zones || []) {
    if ((zone.mapId || "midgard_front") !== (map.id || "midgard_front")) continue;
    addZonePlane(zone);
  }
}

function addZonePlane(zone) {
  const bounds = zone.bounds;
  if (!bounds) return;
  const width = bounds.xMax - bounds.xMin;
  const height = bounds.yMax - bounds.yMin;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      color: zone.color || "#8fc7ff",
      transparent: true,
      opacity: zone.protected ? 0.16 : zone.pvp ? 0.18 : 0.1,
      side: THREE.DoubleSide,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(bounds.xMin + width / 2, 0.02, bounds.yMin + height / 2);
  mapGroup.add(mesh);
  gridMeshes.push(mesh);
}

function clearMap() {
  for (const mesh of gridMeshes) mapGroup.remove(mesh);
  gridMeshes.length = 0;
}

function animate() {
  requestAnimationFrame(animate);
  updateLocalMovement();
  for (const mesh of unitMeshes.values()) {
    mesh.position.lerp(mesh.userData.target, 0.18);
    mesh.rotation.y += 0.012;
  }
  updateCamera();
  renderer.render(scene, camera);
}

function updateLocalMovement() {
  if (!selfState || !moveTarget) return;
  const dx = moveTarget.x - selfState.x;
  const dy = moveTarget.y - selfState.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.04) return;
  const step = Math.min(0.055, distance);
  selfState = {
    ...selfState,
    x: selfState.x + (dx / distance) * step,
    y: selfState.y + (dy / distance) * step,
  };
  const mesh = unitMeshes.get(selfState.id || selfId);
  if (mesh) mesh.userData.target.set(selfState.x, 0, selfState.y);
  send({ type: "state", x: selfState.x, y: selfState.y });
}

function handleSceneClick(event) {
  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  const unitHit = raycaster.intersectObjects([...unitMeshes.values()], false)
    .find((hit) => hit.object.userData.entity?.id !== selfId);
  if (unitHit) {
    const entity = unitHit.object.userData.entity;
    selectedTargetId = entity.id;
    refreshTargetPanel();
    sceneStatus.textContent = `Targeting ${entity.name}.`;
    return;
  }
  if (!raycaster.ray.intersectPlane(groundPlane, clickPoint)) return;
  const map = currentMap();
  moveTarget = {
    x: clamp(clickPoint.x, 0.4, (map.width || 20) - 0.4),
    y: clamp(clickPoint.z, 0.4, (map.height || 20) - 0.4),
  };
  selectedTargetId = null;
  refreshTargetPanel();
  sceneStatus.textContent = `Moving to ${moveTarget.x.toFixed(1)}, ${moveTarget.y.toFixed(1)}.`;
}

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
}

function refreshTargetPanel() {
  if (!selectedTargetId) {
    targetStatus.textContent = "No target selected.";
    return;
  }
  const mesh = unitMeshes.get(selectedTargetId);
  const entity = mesh?.userData.entity;
  targetStatus.textContent = entity
    ? `${entity.name} | ${entity.faction || "Neutral"} | HP ${Math.ceil(entity.hp || 0)}/${Math.ceil(entity.maxHp || 0)}`
    : "Target lost.";
}

function updateCamera() {
  const horizontal = Math.cos(orbitPitch) * orbitDistance;
  camera.position.set(
    cameraTarget.x + Math.cos(orbitYaw) * horizontal,
    Math.sin(orbitPitch) * orbitDistance,
    cameraTarget.z + Math.sin(orbitYaw) * horizontal,
  );
  camera.lookAt(cameraTarget);
}

function resetCamera() {
  orbitYaw = Math.PI * 0.75;
  orbitPitch = Math.PI / 4.2;
  orbitDistance = 24;
}

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function currentMap() {
  return window.GameData.maps?.find((map) => map.id === selfState?.mapId) || window.GameData.maps?.[0] || { width: 20, height: 20 };
}

function send(payload) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

function getAccountId() {
  const key = "eddaheim.threeAccountId";
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const next = crypto.randomUUID();
  localStorage.setItem(key, next);
  return next;
}

function entityColor(entity) {
  if (entity.kind === "player") return entity.faction === "Demon" ? "#df5b61" : "#8fc7ff";
  if (entity.boss) return "#e0b84f";
  if (entity.faction === "Demon") return "#d95f70";
  if (entity.faction === "Human") return "#69a8d8";
  return "#c69cff";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
