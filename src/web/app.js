// File: app.js 
// Program: GalaxyHop 
// Author: Bernadette Burks 
// Created: 5-17-2026 
// Description: Main application logic for the GalaxyHop Dashboard 

// Import necessary modules from Three.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Utility function to get DOM elements by ID
const $ = (id) => document.getElementById(id);
const fallbackPalette = { mercury: 0x928579, venus: 0xe8b66d, mars: 0xc76449, jupiter: 0xd79a70, saturn: 0xd8bd8a, uranus: 0x83c7d2, neptune: 0x436bd1, pluto: 0xb9a6a2, earth: 0x477fba, moon: 0xb9b5b1, hyperion: 0x806f66 };
let bodies = {}, selected = 'hyperion', activeMesh = null, frameId = 0, apiKey = localStorage.getItem('galaxyhop-nasa-key') || '';

// Initialize Three.js scene, camera, and renderer
const stage = $('planet-stage');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x141417);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 0, 6.4);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
stage.prepend(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.enableDamping = true;
controls.minDistance = 3.4;
controls.maxDistance = 9;
controls.autoRotate = true;
controls.autoRotateSpeed = .38;
scene.add(new THREE.AmbientLight(0xbbb6ca, 1.1));
const keyLight = new THREE.DirectionalLight(0xffe6da, 3.4); keyLight.position.set(-4, 3, 5); scene.add(keyLight);
const rimLight = new THREE.PointLight(0xfa5da3, 12, 12); rimLight.position.set(3, -1, -3); scene.add(rimLight);
const stars = new THREE.BufferGeometry();
const starPositions = [];
for (let i = 0; i < 850; i++) { const radius = 10 + Math.random() * 24, theta = Math.random() * Math.PI * 2, phi = Math.acos(2 * Math.random() - 1); starPositions.push(radius * Math.sin(phi) * Math.cos(theta), radius * Math.sin(phi) * Math.sin(theta), radius * Math.cos(phi)); }
stars.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xded6e1, size: .035, transparent: true, opacity: .8 })));

// Handle window resizing
function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage); resize();
function animate() { frameId = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); } animate();

// Clear the current celestial body from the scene
function clearBody() { if (activeMesh) { scene.remove(activeMesh); activeMesh.traverse?.(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material.dispose(); } }); activeMesh = null; } }
function makeFallback(body) {
  const group = new THREE.Group();
  const color = fallbackPalette[body.id] || 0x8d7d79;
  const geo = new THREE.SphereGeometry(1.27, 96, 72);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .84, metalness: .02 });
  const globe = new THREE.Mesh(geo, mat); group.add(globe);
  // Fine surface relief keeps every catalog destination visibly dimensional.
  const textureCanvas = document.createElement('canvas'); textureCanvas.width = 512; textureCanvas.height = 256;
  const ctx = textureCanvas.getContext('2d'); ctx.fillStyle = '#777'; ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1700; i++) { const x = Math.random() * 512, y = Math.random() * 256, r = 1 + Math.random() * 5; ctx.fillStyle = `rgba(${Math.random() > .5 ? '240,230,220' : '35,28,31'},${.05 + Math.random() * .18})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  const map = new THREE.CanvasTexture(textureCanvas); map.colorSpace = THREE.SRGBColorSpace; mat.map = map; mat.needsUpdate = true;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.31, 72, 56), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .11, side: THREE.BackSide })); group.add(shell);
  if (['saturn', 'jupiter'].includes(body.id)) { const ring = new THREE.Mesh(new THREE.RingGeometry(1.56, 2.12, 96), new THREE.MeshStandardMaterial({ color: 0xc5a993, side: THREE.DoubleSide, transparent: true, opacity: .74, roughness: 1 })); ring.rotation.x = Math.PI / 2.35; group.add(ring); }
  return group;
}

// Display the selected celestial body and update the UI with its properties
function showBody(body) {
  selected = body.id; clearBody(); $('viewer-loading').style.display = 'block'; $('viewer-loading').textContent = 'PREPARING ' + body.name.toUpperCase() + '…';
  if (body.model) { new GLTFLoader().load(body.model, gltf => { if (selected !== body.id) return; activeMesh = gltf.scene; const box = new THREE.Box3().setFromObject(activeMesh); const size = box.getSize(new THREE.Vector3()); const scale = 2.65 / Math.max(size.x, size.y, size.z); activeMesh.scale.setScalar(scale); const center = box.getCenter(new THREE.Vector3()); activeMesh.position.set(-center.x * scale, -center.y * scale, -center.z * scale); scene.add(activeMesh); $('viewer-loading').style.display = 'none'; }, undefined, () => { if (selected === body.id) fallback(); }); }
  else fallback();
  function fallback() { if (selected !== body.id) return; activeMesh = makeFallback(body); scene.add(activeMesh); $('viewer-loading').style.display = 'none'; }
  const count = Object.keys(bodies).length, idx = Object.keys(bodies).indexOf(body.id) + 1;
  $('viewer-title').textContent = body.name; $('viewer-name').textContent = body.name.toUpperCase(); $('viewer-type').textContent = body.category.toUpperCase(); $('body-index').textContent = String(idx).padStart(2, '0') + ' / ' + String(count).padStart(2, '0');
  $('gravity').textContent = Number(body.gravity).toFixed(body.gravity < 1 ? 3 : 2); $('temperature').textContent = body.temperature > 0 ? '+' + body.temperature : body.temperature;
  $('atmosphere').textContent = body.atmosphere; $('radiation').textContent = body.radiation; $('day-length').textContent = body.dayLength; $('survivability').textContent = body.survivability; $('fact').textContent = body.fact;
  $('weather-temp').textContent = body.temperature > 0 ? '+' + body.temperature : body.temperature;
  const pressure = { None: 0, 'Trace exosphere': 3, Thin: 12, 'Thin nitrogen': 18, Breathable: 62, Thick: 82, 'Carbon dioxide': 88, 'Mostly carbon dioxide': 18, 'Hydrogen + helium': 74, 'Hydrogen + methane': 55 };
  const pressureValue = pressure[body.atmosphere] ?? 12; const comfort = Math.max(2, 100 - Math.min(98, Math.abs(body.temperature - 15) * .34) - Math.max(0, Math.abs(body.gravity - 9.81) * 2.1));
  $('pressure-label').textContent = pressureValue < 5 ? 'Near vacuum' : pressureValue < 30 ? 'Very thin' : pressureValue < 70 ? 'Low' : 'Dense'; $('pressure-bar').style.width = pressureValue + '%'; $('comfort-label').textContent = Math.round(comfort) + '%'; $('comfort-bar').style.width = comfort + '%';
  $('weather-orb').textContent = body.temperature > 150 ? '☼' : '◐'; $('weather-orb').style.color = body.temperature > 150 ? '#f78e63' : '#aab8ff';
  updateSimulation();
}

// Update the simulation values based on user input and the selected celestial body's properties
function updateSimulation() { const body = bodies[selected]; if (!body) return; const weight = Number($('weight-input').value) || 150, jump = Number($('jump-input').value) || 18; const factor = body.gravity / 9.81; const localWeight = Math.round(weight * factor * 10) / 10; const localJump = Math.round(jump / factor * 10) / 10; $('local-weight').textContent = localWeight.toLocaleString(); $('local-jump').textContent = localJump.toLocaleString(); $('jump-meter').style.left = Math.min(37, Math.max(4, Math.log10(localJump + 1) * 12)) + 'px'; }

// Initialize the application by fetching celestial body data and loading the Astronomy Picture of the Day
async function init() {
  try { if (window.GALAXYHOP_BODIES) bodies = window.GALAXYHOP_BODIES; else { const res = await fetch('/api/bodies'); bodies = await res.json(); } const select = $('body-select'); select.innerHTML = Object.values(bodies).map(b => `<option value="${b.id}">${b.name} · ${b.category}</option>`).join(''); $('body-count').textContent = String(Object.keys(bodies).length).padStart(2, '0'); select.value = bodies.hyperion ? 'hyperion' : Object.keys(bodies)[0]; showBody(bodies[select.value]); }
  catch (e) { $('fact').textContent = 'Could not load the local celestial body catalog.'; }
  loadApod();
}

// Construct the API query string with the NASA API key if available
function apiQuery() { const key = encodeURIComponent(apiKey || (window.GALAXYHOP_STREAMLIT ? 'DEMO_KEY' : '')); return key ? '?api_key=' + key : ''; }
async function loadApod() { try { const url = window.GALAXYHOP_STREAMLIT ? 'https://api.nasa.gov/planetary/apod' : '/api/nasa/apod'; const response = await fetch(url + apiQuery()); if (!response.ok) throw Error('NASA API unavailable'); const data = await response.json(); $('apod-title').textContent = data.title || 'NASA Astronomy Picture of the Day'; $('apod-date').textContent = data.date || 'NASA OPEN API'; $('apod-explanation').textContent = data.explanation || 'An image from NASA’s daily archive.'; $('apod-link').href = data.url || 'https://apod.nasa.gov/apod/astropix.html'; if (data.media_type === 'image' && data.url) { const image = $('apod-image'); image.src = data.hdurl || data.url; image.onload = () => { image.style.display = 'block'; $('apod-placeholder').style.display = 'none'; }; } } catch (e) { $('apod-date').textContent = 'NASA API OFFLINE'; $('apod-title').textContent = 'Archive connection unavailable'; $('apod-explanation').textContent = 'Add a NASA key in settings or try again when the network is available.'; } }
async function loadRover() { const dialog = $('rover-dialog'), gallery = $('rover-gallery'); dialog.showModal(); gallery.innerHTML = '<p>Fetching rover images…</p>'; try { const key = encodeURIComponent(apiKey || 'DEMO_KEY'); const url = window.GALAXYHOP_STREAMLIT ? `https://api.nasa.gov/mars-photos/api/v1/rovers/curiosity/photos?sol=1000&api_key=${key}` : '/api/nasa/rover?rover=curiosity&sol=1000' + (apiKey ? '&api_key=' + key : ''); const response = await fetch(url); if (!response.ok) throw Error('NASA API unavailable'); const data = await response.json(); const photos = (data.photos || []).slice(0, 9); if (!photos.length) { gallery.innerHTML = '<p>No images returned for this sol. Try again later or add a personal NASA API key.</p>'; return; } gallery.innerHTML = photos.map(p => `<a href="${p.img_src}" target="_blank" rel="noreferrer"><img src="${p.img_src}" alt="Curiosity rover on sol ${p.sol}" loading="lazy"></a>`).join(''); $('rover-status').textContent = `Curiosity · sol 1000 · ${photos.length} shown`; } catch (e) { gallery.innerHTML = '<p>NASA rover photos are unavailable right now. Check the API key or network connection.</p>'; } }
async function loadPlanetImages() { const body = bodies[selected], dialog = $('images-dialog'), gallery = $('images-gallery'); $('images-title').textContent = body.name + ' imagery'; dialog.showModal(); gallery.innerHTML = '<p>Searching NASA’s image library…</p>'; try { const url = window.GALAXYHOP_STREAMLIT ? 'https://images-api.nasa.gov/search?media_type=image&page_size=12&q=' : '/api/nasa/images?q='; const response = await fetch(url + encodeURIComponent(body.name + ' planet')); if (!response.ok) throw Error('NASA image library unavailable'); const data = await response.json(); const items = (data.collection?.items || []).filter(item => item.links?.some(link => link.render === 'image')).slice(0, 9); if (!items.length) { gallery.innerHTML = '<p>No matching NASA images were returned.</p>'; return; } gallery.innerHTML = items.map(item => { const img = item.links.find(link => link.render === 'image').href, title = item.data?.[0]?.title || body.name + ' from NASA'; return `<a href="${img}" target="_blank" rel="noreferrer" title="${title.replaceAll('"', '&quot;')}"><img src="${img}" alt="${title.replaceAll('"', '&quot;')}" loading="lazy"></a>` }).join(''); } catch (e) { gallery.innerHTML = '<p>The NASA image library is unavailable right now. Please try again later.</p>'; } }

// Attach event listeners to UI elements for user interactions
$('body-select').addEventListener('change', e => showBody(bodies[e.target.value])); $('weight-input').addEventListener('input', updateSimulation); $('jump-input').addEventListener('input', updateSimulation); $('view-reset').addEventListener('click', () => { controls.reset(); camera.position.set(0, 0, 6.4); controls.update(); }); $('apod-refresh').addEventListener('click', loadApod); $('rover-load').addEventListener('click', loadRover); $('rover-close').addEventListener('click', () => $('rover-dialog').close());
$('image-search').addEventListener('click', loadPlanetImages); $('images-close').addEventListener('click', () => $('images-dialog').close());
$('settings-open').addEventListener('click', () => { $('api-key').value = apiKey; $('settings-dialog').showModal(); }); $('save-key').addEventListener('click', e => { e.preventDefault(); apiKey = $('api-key').value.trim(); localStorage.setItem('galaxyhop-nasa-key', apiKey); $('settings-dialog').close(); loadApod(); });
setInterval(() => { $('clock').textContent = new Date().toISOString().slice(11, 16) + ' UTC'; }, 1000);
init();
