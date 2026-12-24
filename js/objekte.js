/*
  Ein 3D-Objekt je Station (.platz mit data-objekt). Es schwebt neben den Widgets,
  bleibt beim Lesen auf Augenhöhe und dreht sich beim Scrollen herein und hinaus.
  Man kann es anfassen und drehen, anklicken, und es reagiert auf das Aufklappen daneben.

  Sparsam: kein Leuchteffekt, gerechnet wird nur, solange ein Objekt zu sehen ist,
  und auf langsamen Geräten sinkt die Auflösung von selbst.
  Maßstab: 1 Einheit in der Szene = 100 CSS-Pixel.
*/
import * as THREE from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { RoomEnvironment } from './RoomEnvironment.js';

/* Die Farben kommen aus dem Stil der Seite (--grund und --akzent in index.html) */
const stil = (n) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim());
const AKZENT = 'akzent', GELB = '#dfae48', PX = 100, WINKEL = 28;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const klemme = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- Bausteine ---------- */

const akzentStoffe = [];
const lack = (f, r = 0.22) => { const m = new THREE.MeshPhysicalMaterial({ color: f === AKZENT ? '#ffffff' : f, roughness: r + 0.08, clearcoat: 0.7, clearcoatRoughness: 0.2 }); if (f === AKZENT) akzentStoffe.push(m); return m; };
const metall = (f, r = 0.18) => new THREE.MeshStandardMaterial({ color: f, roughness: r, metalness: 1 });
const matt = (f, r = 0.7) => new THREE.MeshStandardMaterial({ color: f, roughness: r });
const netz = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const gruppe = (...o) => { const g = new THREE.Group(); o.flat().forEach((x) => g.add(x)); return g; };
const quader = (b, h, t, r, m, x, y, z) => netz(new RoundedBoxGeometry(b, h, t, 5, r), m, x, y, z);
function scheibe(r, h, m, s = 48) {                      // Zylinder mit weichen Kanten
  const f = Math.min(r, h) * 0.22, p = [[0, -h / 2]];
  for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI / 2; p.push([r - f + Math.sin(a) * f, -h / 2 + f - Math.cos(a) * f]); }
  for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI / 2; p.push([r - f + Math.cos(a) * f, h / 2 - f + Math.sin(a) * f]); }
  p.push([0, h / 2]);
  return new THREE.Mesh(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), s), m);
}
function form(p, tiefe, fase, m) {                       // Umriss mit Dicke
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map((q) => new THREE.Vector2(...q))), { depth: tiefe, bevelEnabled: true, bevelSize: fase, bevelThickness: fase, bevelSegments: 3 });
  g.translate(0, 0, -tiefe / 2); return new THREE.Mesh(g, m);
}
function flaechen(dreiecke, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(dreiecke.flat(2), 3)); g.computeVertexNormals(); return new THREE.Mesh(g, m); }

/* ---------- Objekte ---------- */

const OBJEKTE = {
  q() {
    const m = lack(AKZENT, 0.16), strich = netz(new THREE.CapsuleGeometry(0.30, 0.62, 10, 28), m, 0.72, -0.78, 0.16); strich.rotation.z = Math.PI / 4;
    return { o: gruppe(netz(new THREE.TorusGeometry(0.86, 0.37, 32, 80), m), strich, netz(new THREE.SphereGeometry(0.20, 28, 20), lack(GELB, 0.15), 1.38, 1.02, 0.2)), gross: 1.10, dreh: 0.42 };
  },
  schwert() {
    const stahl = metall('#e9eef7'), gold = metall(GELB, 0.24), griff = scheibe(0.105, 0.86, lack(AKZENT)); stahl.side = THREE.DoubleSide; griff.position.y = -0.98;
    const b = 0.25, o = 1.62, u = -0.42, t = 0.10, V = [[0, 2.02, 0], [-b, o, 0], [b, o, 0], [0, o, t], [0, o, -t], [-b, u, 0], [b, u, 0], [0, u, t], [0, u, -t]];
    const klinge = flaechen([[0, 1, 3], [0, 3, 2], [0, 4, 1], [0, 2, 4], [1, 5, 7], [1, 7, 3], [3, 7, 6], [3, 6, 2], [1, 4, 8], [1, 8, 5], [2, 6, 8], [2, 8, 4]].map((d) => d.map((i) => V[i])), stahl);
    const ringe = [0, 1, 2, 3].map((i) => { const x = netz(new THREE.TorusGeometry(0.108, 0.026, 10, 28), gold, 0, -0.70 - i * 0.19, 0); x.rotation.x = Math.PI / 2; return x; });
    const a = gruppe(klinge, griff, ringe, quader(1.25, 0.22, 0.30, 0.10, gold, 0, -0.52, 0), netz(new THREE.SphereGeometry(0.19, 28, 20), gold, 0, -1.48, 0), netz(new THREE.SphereGeometry(0.10, 20, 14), lack(AKZENT, 0.08), 0, -0.52, 0.15));
    a.position.y = -0.24; const k = gruppe(a); k.rotation.z = -0.62; return { o: gruppe(k), gross: 1.14, dreh: 0.60 };
  },
  flieger() {
    const w = matt('#ffffff', 0.5); w.side = THREE.DoubleSide; w.flatShading = true;
    const N = [0, 0, 1.75], L = [-1.25, 0.20, -1.15], R = [1.25, 0.20, -1.15], ML = [-0.17, 0.10, -1.15], MR = [0.17, 0.10, -1.15], K = [0, -0.62, -1.0];
    const g = flaechen([[N, L, ML], [N, MR, R], [N, ML, K], [N, K, MR]], w); g.rotation.set(0.42, -0.95, 0.10); return { o: gruppe(g), gross: 1.24, dreh: 0.42, schweben: 1.7 };
  },
  hantel() {
    const s = lack('#24292b', 0.30), chrom = metall('#dfe4ee', 0.16), rot = lack(AKZENT, 0.2), g = gruppe(scheibe(0.115, 2.9, chrom, 32));
    [-1, 1].forEach((v) => { [[0.66, 0.26, 0.78, s], [0.58, 0.18, 1.02, rot], [0.46, 0.16, 1.20, s], [0.17, 0.16, 1.38, chrom]].forEach(([r, h, y, m]) => { const o = scheibe(r, h, m); o.position.y = y * v; g.add(o); }); });
    g.rotation.set(0.25, 0, Math.PI / 2 - 0.42); return { o: gruppe(g), gross: 1.08, dreh: 0.55 };
  },
  paket() {
    const band = lack('#fff3dc', 0.35), umriss = new THREE.Shape(); umriss.moveTo(0, -0.34); umriss.bezierCurveTo(0.34, -0.20, 0.34, 0.16, 0, 0.40); umriss.bezierCurveTo(-0.34, 0.16, -0.34, -0.20, 0, -0.34);
    const blatt = new THREE.Mesh(new THREE.ExtrudeGeometry(umriss, { depth: 0.02, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 20 }), lack('#5f8f5c', 0.3)), rippe = quader(0.03, 0.56, 0.02, 0.008, band, 0, 0, 0.05), zeichen = gruppe(blatt, rippe); zeichen.position.set(-0.52, -0.16, 0.89); zeichen.rotation.z = -0.55;
    const a = gruppe(quader(1.75, 1.45, 1.75, 0.06, matt('#c49468', 0.85)), quader(0.34, 1.475, 1.775, 0.05, band), quader(0.62, 0.40, 0.03, 0.012, band, 0.45, -0.32, 0.885), zeichen); a.rotation.x = 0.42; return { o: gruppe(a), gross: 1.12, dreh: 0.50, grund: 0.60 };
  },
  medaille() {
    const gold = metall(GELB, 0.22), hell = lack('#e9c56c', 0.28), stoff = lack(AKZENT, 0.45), weiss = lack('#ffffff', 0.2);
    const flach = (o, z) => { o.rotation.x = Math.PI / 2; o.position.set(0, 0.34, z); return o; };
    const rand = netz(new THREE.TorusGeometry(0.92, 0.10, 18, 72), gold, 0, 0.34, 0.12), bandL = form([[-0.62, -0.20], [-0.04, -0.34], [-0.30, -1.66], [-0.56, -1.36], [-0.92, -1.50]], 0.05, 0.03, stoff), bandR = form([[0.62, -0.20], [0.04, -0.34], [0.30, -1.66], [0.56, -1.36], [0.92, -1.50]], 0.05, 0.03, stoff); bandL.position.z = -0.08; bandR.position.z = -0.14;
    const haken = [[-0.27, 0.19, -Math.PI / 4 + Math.PI / 2, 0.34], [0.15, 0.35, -Math.PI / 4, 0.80]].map(([x, y, d, l]) => { const o = netz(new THREE.CapsuleGeometry(0.095, l, 8, 20), weiss, x, y, 0.255); o.rotation.z = d; return o; });
    return { o: gruppe(flach(scheibe(1.0, 0.24, gold, 64), 0), flach(scheibe(0.84, 0.06, hell, 56), 0.12), rand, bandL, bandR, haken), gross: 1.08, dreh: 0.70 };
  },
  brief() {
    const klappe = form([[-1.14, 0.72], [1.14, 0.72], [0.10, -0.16], [-0.10, -0.16]], 0.03, 0.05, lack('#eef1ff', 0.35)), siegel = scheibe(0.23, 0.09, lack(AKZENT, 0.18)); klappe.position.z = 0.13; siegel.rotation.x = Math.PI / 2; siegel.position.set(0, -0.10, 0.20);
    return { o: gruppe(quader(2.5, 1.66, 0.22, 0.09, lack('#ffffff', 0.32)), klappe, siegel), gross: 1.16, dreh: 0.42, einfahrt: 0.7 };
  }
};

/* ---------- Szene ---------- */

export function starte(leinwand) {
  const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.92;   // hält die Farben kräftig
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(WINKEL, 1, 3, 60), licht = new THREE.PMREMGenerator(renderer), sonne = new THREE.DirectionalLight('#ffffff', 2.2);
  szene.environment = licht.fromScene(new RoomEnvironment(), 0.03).texture; szene.environmentIntensity = 0.85; licht.dispose(); sonne.position.set(-3, 5, 6); szene.add(sonne);

  const seite = document.documentElement, grund = new THREE.Color();
  const stationen = [...document.querySelectorAll('.platz')].map((el, i) => { const s = { el, i, einfahrt: 3.0, grund: 0, schweben: 1, rx: 0, ry: 0, vx: 0, vy: 0, huepf: 0, vh: 0, griff: false, ...OBJEKTE[el.dataset.objekt]() }; s.o.visible = false; szene.add(s.o); if (!ruhig) anfassen(s); return s; });
  function anfassen(s) {
    let x = 0, y = 0, t = 0, weg = 0;
    s.el.addEventListener('pointerdown', (e) => { if (e.button) return; s.griff = true; x = e.clientX; y = e.clientY; t = e.timeStamp; weg = 0; s.vx = s.vy = 0; s.el.classList.add('gegriffen'); s.el.setPointerCapture(e.pointerId); });
    s.el.addEventListener('pointermove', (e) => {
      if (!s.griff) return; const dx = e.clientX - x, dy = e.clientY - y, dt = Math.max(8, e.timeStamp - t) / 1000; x = e.clientX; y = e.clientY; t = e.timeStamp; weg += Math.abs(dx) + Math.abs(dy);
      s.ry += dx * 0.011; s.rx = klemme(s.rx + dy * 0.008, -1.1, 1.1); s.vy = klemme(s.vy * 0.6 + dx * 0.011 / dt * 0.4, -16, 16);
    });
    const los = (e) => { if (!s.griff) return; s.griff = false; s.el.classList.remove('gegriffen'); if (e.type === 'pointerup' && weg < 6) { s.vy += 11; s.vh += 3.2; } };
    s.el.addEventListener('pointerup', los); s.el.addEventListener('pointercancel', los);
    s.el.addEventListener('anstoss', (e) => { s.vy += 10 * e.detail; s.vh += 2.4 * Math.abs(e.detail); });
  }
  // Drehung läuft aus und pendelt sich so ein, dass das Objekt wieder nach vorn schaut
  function schwingen(s, dt) {
    if (!s.griff) {
      const vorn = Math.round(s.ry / (2 * Math.PI)) * 2 * Math.PI, ruhe = Math.abs(s.vy) < 5 ? 14 : 0;
      s.vy += ((vorn - s.ry) * ruhe - s.vy * (ruhe ? 3.4 : 1.7)) * dt; s.ry += s.vy * dt; s.vx += (-s.rx * 40 - s.vx * 8) * dt; s.rx += s.vx * dt;
    }
    s.vh += (-s.huepf * 95 - s.vh * 8.5) * dt; s.huepf += s.vh * dt;
  }
  let toene = [], mx = 0, my = 0, zx = 0, zy = 0, w = 0, h = 0, dichte = Math.min(devicePixelRatio || 1, 1.6), zeit = 0, letzte = 0, laeuft = false, vorher = scrollY, schwung = 0, leer = false, gezaehlt = 0, langsam = 0, stufe = 0, farbeAlt = '', auftakt = ruhig ? 1 : 0;

  // Der Hintergrund wird zur Mitte der Seite nur ganz leicht dunkler
  function faerben() { const g = stil('--grund'), a = stil('--akzent'); akzentStoffe.forEach((m) => m.color.copy(a)); toene = stationen.map((s, i) => g.clone().multiplyScalar(1 - 0.13 * Math.sin(Math.PI * i / (stationen.length - 1)))); farbeAlt = ''; leer = false; }
  function groesse() {
    w = leinwand.clientWidth; h = leinwand.clientHeight; renderer.setPixelRatio(dichte); renderer.setSize(w, h, false);
    kamera.aspect = w / h; kamera.updateProjectionMatrix(); kamera.position.z = h / PX / 2 / Math.tan(WINKEL / 2 * Math.PI / 180);
    leer = false;
  }
  // Jedes Mal frisch gemessen, weil sich die Seite beim Aufklappen laufend verschiebt
  function messen() { stationen.forEach((s) => { const b = s.el.getBoundingClientRect(); s.x = (b.left + b.width / 2 - w / 2) / PX; s.oben = b.top + scrollY; s.unten = s.oben + b.height; s.halb = Math.min(b.width, b.height, 540) / 2; s.r = s.halb / PX / 2.05; }); }
  function zeichnen() {
    messen();
    const mitte = scrollY + h / 2; let sichtbar = false, f = 0;
    stationen.forEach((s, i) => {
      // In hohen Abschnitten bleibt das Objekt auf Augenhöhe, bis der Abschnitt zu Ende ist
      const y = klemme(mitte, Math.min(s.oben + s.halb, (s.oben + s.unten) / 2), Math.max(s.unten - s.halb, (s.oben + s.unten) / 2)), dy = (y - mitte) / h, t = zeit + i * 1.7;
      if (i) f += klemme((mitte - s.oben) / (h * 0.9) + 0.5, 0, 1);
      s.o.visible = Math.abs(dy) * h < h / 2 + s.halb * 1.35; if (!s.o.visible) return; sichtbar = true;
      const g = i ? 1 : 0.4 + 0.6 * (1 - Math.pow(1 - auftakt, 3));
      s.o.position.set(s.x + Math.sin(t * 0.6) * 0.05, -dy * h / PX + Math.sin(t * 1.25) * 0.12 * s.schweben + s.huepf, 0);
      s.o.rotation.set(dy * 0.7 + schwung * 0.5 + Math.sin(t * 0.8) * 0.09 + s.rx + zy * 0.16, dy * -s.einfahrt + s.grund + Math.sin(t * 0.62) * s.dreh - (i ? 0 : (1 - g) * 4) + s.ry + zx * 0.28, Math.sin(t * 0.7) * 0.07);
      s.o.scale.setScalar(s.r * s.gross * g * (1 - Math.min(0.3, Math.abs(dy) * 0.3)) * (1 + s.huepf * 0.22) * (s.griff ? 1.04 : 1));
    });
    const k = Math.min(toene.length - 1.001, f), j = Math.floor(k); grund.copy(toene[j]).lerp(toene[j + 1], k - j);
    const farbe = '#' + grund.getHexString(), neu = farbe !== farbeAlt; if (neu) { farbeAlt = farbe; renderer.setClearColor(grund, 1); seite.style.backgroundColor = farbe; }
    if (sichtbar || !leer || neu) renderer.render(szene, kamera); leer = !sichtbar;
  }
  function takt(jetzt) {
    if (document.hidden || document.body.classList.contains('locked')) { laeuft = false; return; }
    requestAnimationFrame(takt);
    const roh = jetzt - letzte; if (stufe === 2 && roh < 30 && scrollY === vorher && !stationen.some((s) => s.griff)) return;
    letzte = jetzt; const dt = Math.min(0.05, roh / 1000); if (!dt) return;
    if (!leer && roh < 250) { gezaehlt++; if (roh > 24) langsam++; if (gezaehlt === 60) { if (langsam > 26 && stufe < 2) { stufe++; dichte = Math.max(0.8, dichte * 0.72); groesse(); } gezaehlt = langsam = 0; } }
    zeit += dt; auftakt = Math.min(1, auftakt + dt / 1.5); schwung += (klemme((scrollY - vorher) / dt / 2400, -1, 1) - schwung) * (1 - Math.exp(-dt * 6)); vorher = scrollY;
    zx += (mx - zx) * (1 - Math.exp(-dt * 5)); zy += (my - zy) * (1 - Math.exp(-dt * 5)); stationen.forEach((s) => schwingen(s, Math.min(dt, 0.033))); zeichnen();
  }
  const an = () => { if (ruhig) zeichnen(); else if (!laeuft && !document.hidden) { laeuft = true; letzte = performance.now(); requestAnimationFrame(takt); } };

  faerben(); groesse(); zeichnen(); an();
  addEventListener('farbwechsel', () => { faerben(); zeichnen(); });
  if (ruhig) addEventListener('scroll', zeichnen, { passive: true });
  else if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { mx = e.clientX / w * 2 - 1; my = e.clientY / h * 2 - 1; }, { passive: true });   // Objekte schauen leicht zum Mauszeiger
  document.addEventListener('visibilitychange', an);
  new MutationObserver(an).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  let uhr; const neu = () => { clearTimeout(uhr); uhr = setTimeout(() => { groesse(); zeichnen(); }, 120); }; new ResizeObserver(neu).observe(document.body); addEventListener('resize', neu);
}
