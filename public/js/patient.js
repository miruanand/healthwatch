// patient.js — Full Report Page

function updateClock() {
  const el = document.getElementById('headerTime');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
setInterval(updateClock, 1000);
updateClock();

// ECG Canvas
const ecgCanvas = document.getElementById('ecgCanvasFull');
const ecgCtx = ecgCanvas ? ecgCanvas.getContext('2d') : null;
const ECG_POINTS = [];

function resizeEcg() {
  if (!ecgCanvas) return;
  ecgCanvas.width = ecgCanvas.offsetWidth;
  ecgCanvas.height = ecgCanvas.offsetHeight;
}

function drawECG() {
  if (!ecgCtx || !ecgCanvas) { requestAnimationFrame(drawECG); return; }
  const w = ecgCanvas.width, h = ecgCanvas.height;
  ecgCtx.clearRect(0, 0, w, h);
  ecgCtx.fillStyle = '#060b12';
  ecgCtx.fillRect(0, 0, w, h);

  ecgCtx.strokeStyle = 'rgba(56,189,248,0.06)';
  ecgCtx.lineWidth = 1;
  for (let x = 0; x < w; x += 30) { ecgCtx.beginPath(); ecgCtx.moveTo(x,0); ecgCtx.lineTo(x,h); ecgCtx.stroke(); }
  for (let y = 0; y < h; y += 20) { ecgCtx.beginPath(); ecgCtx.moveTo(0,y); ecgCtx.lineTo(w,y); ecgCtx.stroke(); }

  if (ECG_POINTS.length >= 2) {
    const min = Math.min(...ECG_POINTS), max = Math.max(...ECG_POINTS);
    const range = max - min || 1;
    const mapY = v => h - ((v - min) / range) * (h * 0.75) - h * 0.125;
    const step = w / (ECG_POINTS.length - 1);

    ecgCtx.shadowBlur = 14; ecgCtx.shadowColor = '#22d3a5';
    ecgCtx.strokeStyle = 'rgba(34,211,165,0.3)'; ecgCtx.lineWidth = 3;
    ecgCtx.beginPath();
    ECG_POINTS.forEach((v, i) => { const x = i * step; i === 0 ? ecgCtx.moveTo(x, mapY(v)) : ecgCtx.lineTo(x, mapY(v)); });
    ecgCtx.stroke();

    ecgCtx.shadowBlur = 0; ecgCtx.strokeStyle = '#22d3a5'; ecgCtx.lineWidth = 1.5;
    ecgCtx.beginPath();
    ECG_POINTS.forEach((v, i) => { const x = i * step; i === 0 ? ecgCtx.moveTo(x, mapY(v)) : ecgCtx.lineTo(x, mapY(v)); });
    ecgCtx.stroke();
  }

  requestAnimationFrame(drawECG);
}

window.addEventListener('resize', resizeEcg);
resizeEcg();
drawECG();

// Helpers
function setVal(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }

function setBadge(id, label, level) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = label;
  el.className = 'badge';
  if (level === 'warn') el.classList.add('warn');
  if (level === 'crit') el.classList.add('crit');
}

function processData(data) {
  const spo2 = data.spo2 || 0;
  const temp = data.temperature || 0;
  const ax = data.accel_x || 0;
  const ay = data.accel_y || 0;
  const az = data.accel_z || 0;
  const fall = data.fall_alert || 0;
  const status = data.health_status || 'Monitoring';
  const ts = data.timestamp || 0;

  setVal('rSpo2', spo2 > 0 ? spo2.toFixed(1) : '--');
  if (spo2 <= 0) setBadge('rSpo2Badge', 'No Signal', 'crit');
  else if (spo2 < 90) setBadge('rSpo2Badge', 'Critical', 'crit');
  else if (spo2 < 95) setBadge('rSpo2Badge', 'Low', 'warn');
  else setBadge('rSpo2Badge', 'Normal', '');

  setVal('rTemp', temp > 0 ? temp.toFixed(1) : '--');
  if (temp <= 0) setBadge('rTempBadge', 'No Signal', 'crit');
  else if (temp > 38.5) setBadge('rTempBadge', 'Fever', 'crit');
  else if (temp > 37.2) setBadge('rTempBadge', 'Elevated', 'warn');
  else setBadge('rTempBadge', 'Normal', '');

  setVal('rAx', ax.toFixed(3));
  setVal('rAy', ay.toFixed(3));
  setVal('rAz', az.toFixed(3));

  setVal('rFall', fall === 1 ? 'DETECTED' : 'None');
  setBadge('rFallBadge', fall === 1 ? 'FALL!' : 'Safe', fall === 1 ? 'crit' : '');

  const statusBox = document.getElementById('rHealthStatus');
  if (statusBox) {
    const filteredStatus = (status || 'Monitoring').replace(/heart rate invalid[,;.]?\s*/gi, '').trim() || 'Monitoring';
    statusBox.textContent = filteredStatus;
    statusBox.className = 'health-status-box';
    if (status.includes('Fall') || status.includes('Tachycardia') || status.includes('Low SpO2') || status.includes('Fever')) {
      statusBox.classList.add('alert');
    }
  }

  if (ts > 0) {
    setVal('rTimestamp', new Date(ts * 1000).toLocaleString('en-IN'));
  }
}

function startListeners() {
  const db = window._firebaseDB;
  const ref = window._firebaseRef;
  const onValue = window._firebaseOnValue;
  if (!db || !ref || !onValue) return;

  onValue(ref(db, '/patient'), snap => {
    const data = snap.val();
    if (data) processData(data);
  });

  onValue(ref(db, '/patient/ecg'), snap => {
    const raw = snap.val();
    if (!raw) return;
    const values = raw.split(',').filter(v => v.trim() !== '').map(Number).filter(n => !isNaN(n));
    ECG_POINTS.length = 0;
    ECG_POINTS.push(...values.slice(-600));
  });
}

window.addEventListener('firebase-ready', startListeners);
if (window._firebaseDB) startListeners();