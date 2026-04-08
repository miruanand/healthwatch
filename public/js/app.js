// app.js — HealthWatch Dashboard

// ============ CLOCK ============
function updateClock() {
  const el = document.getElementById('headerTime');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
setInterval(updateClock, 1000);
updateClock();

// ============ ECG CANVAS ============
const ecgCanvas = document.getElementById('ecgCanvas');
const ecgCtx = ecgCanvas ? ecgCanvas.getContext('2d') : null;
const ECG_POINTS = [];
const ECG_HISTORY = 1000;
let ecgAnimFrame;

function resizeEcgCanvas() {
  if (!ecgCanvas) return;
  ecgCanvas.width = ecgCanvas.offsetWidth;
  ecgCanvas.height = ecgCanvas.offsetHeight;
}

function drawECG() {
  if (!ecgCtx || !ecgCanvas) return;
  const w = ecgCanvas.width;
  const h = ecgCanvas.height;
  ecgCtx.clearRect(0, 0, w, h);

  // Background
  ecgCtx.fillStyle = '#060b12';
  ecgCtx.fillRect(0, 0, w, h);

  // Grid lines
  ecgCtx.strokeStyle = 'rgba(56,189,248,0.06)';
  ecgCtx.lineWidth = 1;
  for (let x = 0; x < w; x += 30) {
    ecgCtx.beginPath(); ecgCtx.moveTo(x, 0); ecgCtx.lineTo(x, h); ecgCtx.stroke();
  }
  for (let y = 0; y < h; y += 20) {
    ecgCtx.beginPath(); ecgCtx.moveTo(0, y); ecgCtx.lineTo(w, y); ecgCtx.stroke();
  }

  if (ECG_POINTS.length < 2) {
    ecgAnimFrame = requestAnimationFrame(drawECG);
    return;
  }

  // Glow line
  const minV = Math.min(...ECG_POINTS);
  const maxV = Math.max(...ECG_POINTS);
  const range = maxV - minV || 1;

  const mapY = v => h - ((v - minV) / range) * (h * 0.75) - h * 0.125;
  const stepX = w / (ECG_HISTORY - 1);

  // Outer glow
  ecgCtx.shadowBlur = 12;
  ecgCtx.shadowColor = '#22d3a5';
  ecgCtx.strokeStyle = 'rgba(34,211,165,0.35)';
  ecgCtx.lineWidth = 3;
  ecgCtx.beginPath();
  ECG_POINTS.forEach((v, i) => {
    const x = i * stepX;
    const y = mapY(v);
    i === 0 ? ecgCtx.moveTo(x, y) : ecgCtx.lineTo(x, y);
  });
  ecgCtx.stroke();

  // Bright line
  ecgCtx.shadowBlur = 0;
  ecgCtx.strokeStyle = '#22d3a5';
  ecgCtx.lineWidth = 1.5;
  ecgCtx.beginPath();
  ECG_POINTS.forEach((v, i) => {
    const x = i * stepX;
    const y = mapY(v);
    i === 0 ? ecgCtx.moveTo(x, y) : ecgCtx.lineTo(x, y);
  });
  ecgCtx.stroke();

  // Moving cursor
  const lastX = (ECG_POINTS.length - 1) * stepX;
  const lastY = mapY(ECG_POINTS[ECG_POINTS.length - 1]);
  ecgCtx.beginPath();
  ecgCtx.arc(lastX, lastY, 4, 0, Math.PI * 2);
  ecgCtx.fillStyle = '#22d3a5';
  ecgCtx.shadowBlur = 10;
  ecgCtx.shadowColor = '#22d3a5';
  ecgCtx.fill();
  ecgCtx.shadowBlur = 0;

  ecgAnimFrame = requestAnimationFrame(drawECG);
}

window.addEventListener('resize', resizeEcgCanvas);
resizeEcgCanvas();
drawECG();

// ============ HELPERS ============
function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setStatus(id, label, level) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = label;
  el.className = 'vital-status';
  if (level === 'warn') el.classList.add('warn');
  if (level === 'crit') el.classList.add('crit');
}

function setBar(id, pct) {
  const el = document.getElementById(id);
  if (el) el.style.width = Math.max(0, Math.min(100, pct)) + '%';
}

function addAlert(message, level = 'red') {
  const log = document.getElementById('alertLog');
  if (!log) return;

  const empty = log.querySelector('.alert-empty');
  if (empty) empty.remove();

  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const item = document.createElement('div');
  item.className = 'alert-item';
  item.innerHTML = `
    <span class="alert-dot ${level}"></span>
    <span>${message}</span>
    <span class="alert-time">${time}</span>
  `;
  log.prepend(item);

  // Keep max 20 entries
  const items = log.querySelectorAll('.alert-item');
  if (items.length > 20) items[items.length - 1].remove();
}

// ============ VITAL PROCESSING ============
let lastAlertStates = {};

function processData(data) {
  const spo2 = data.spo2 || 0;
  const temp = data.temperature || 0;
  const ax = data.accel_x || 0;
  const ay = data.accel_y || 0;
  const az = data.accel_z || 0;
  const fall = data.fall_alert || 0;
  const status = data.health_status || '';
  const ts = data.timestamp || 0;

  // SpO2
  setVal('spo2', spo2 > 0 ? spo2.toFixed(1) : '--');
  const spo2Pct = spo2 > 0 ? ((spo2 - 70) / 30) * 100 : 0;
  setBar('spo2Bar', spo2Pct);
  if (spo2 <= 0) setStatus('spo2Status', 'NO SIGNAL', 'crit');
  else if (spo2 < 90) { setStatus('spo2Status', 'CRITICAL', 'crit'); alertOnce('spo2-crit', `🚨 Critical SpO₂: ${spo2.toFixed(1)}%`, 'red'); }
  else if (spo2 < 95) { setStatus('spo2Status', 'LOW', 'warn'); alertOnce('spo2-low', `⚠ Low SpO₂: ${spo2.toFixed(1)}%`, 'orange'); }
  else { setStatus('spo2Status', 'NORMAL', ''); clearAlert('spo2-crit'); clearAlert('spo2-low'); }

  // Temperature
  setVal('temperature', temp > 0 ? temp.toFixed(1) : '--');
  const tempPct = temp > 0 ? ((temp - 35) / 7) * 100 : 0;
  setBar('tempBar', tempPct);
  if (temp <= 0) setStatus('tempStatus', 'NO SIGNAL', 'crit');
  else if (temp > 38.5) { setStatus('tempStatus', 'FEVER', 'crit'); alertOnce('temp-fever', `🌡 High fever: ${temp.toFixed(1)}°C`, 'red'); }
  else if (temp > 37.2) { setStatus('tempStatus', 'ELEVATED', 'warn'); alertOnce('temp-elev', `⚠ Elevated temp: ${temp.toFixed(1)}°C`, 'orange'); }
  else { setStatus('tempStatus', 'NORMAL', ''); clearAlert('temp-fever'); clearAlert('temp-elev'); }

  // Fall
  setVal('accelX', ax.toFixed(2));
  setVal('accelY', ay.toFixed(2));
  setVal('accelZ', az.toFixed(2));

  const fallIcon = document.getElementById('fallIcon');
  const fallText = document.getElementById('fallText');
  const fallCard = document.getElementById('cardFall');

  if (fall === 1) {
    if (fallIcon) { fallIcon.textContent = '!'; fallIcon.className = 'vital-value fall-icon danger'; }
    if (fallText) { fallText.textContent = 'FALL!'; fallText.className = 'fall-text danger'; }
    if (fallCard) fallCard.classList.add('alert');
    setStatus('fallStatus', 'ALERT', 'crit');
    alertOnce('fall', '🚨 FALL DETECTED — Immediate attention required!', 'red');
  } else {
    if (fallIcon) { fallIcon.textContent = '✓'; fallIcon.className = 'vital-value fall-icon'; }
    if (fallText) { fallText.textContent = 'SAFE'; fallText.className = 'fall-text'; }
    if (fallCard) fallCard.classList.remove('alert');
    setStatus('fallStatus', 'SAFE', '');
    clearAlert('fall');
  }

  // Status banner
  const banner = document.getElementById('statusBanner');
  const statusEl = document.getElementById('healthStatus');
  if (statusEl) {
  const filteredStatus = (status || 'Monitoring...').replace(/heart rate invalid[,;.]?\s*/gi, '').trim() || 'Monitoring...';
  statusEl.textContent = filteredStatus;
}
  if (banner) {
    banner.className = 'status-banner';
    if (status && (status.includes('Fall') || status.includes('Tachycardia') || status.includes('Low SpO2') || status.includes('Fever'))) {
      banner.classList.add('alert-status');
    }
  }

  // Timestamp
  if (ts > 0) {
    const date = new Date(ts * 1000);
    setVal('lastUpdate', date.toLocaleTimeString('en-IN'));
  }
}

function alertOnce(key, msg, level) {
  if (!lastAlertStates[key]) {
    addAlert(msg, level);
    lastAlertStates[key] = true;
  }
}

function clearAlert(key) {
  lastAlertStates[key] = false;
}

// ============ FIREBASE LISTENER ============
function startFirebaseListeners() {
  const db = window._firebaseDB;
  const ref = window._firebaseRef;
  const onValue = window._firebaseOnValue;

  if (!db || !ref || !onValue) return;

  // Patient vitals
  onValue(ref(db, '/patient'), snapshot => {
    const data = snapshot.val();
    if (data) processData(data);
  });

  // ECG — append new points so the waveform scrolls continuously
  onValue(ref(db, '/patient/ecg'), snapshot => {
    const raw = snapshot.val();
    if (!raw || typeof raw !== 'string') return;
    const values = raw.split(',')
      .map(v => v.trim())
      .filter(v => v !== '')
      .map(Number)
      .filter(n => !isNaN(n) && n >= 0 && n <= 4095);
    if (values.length === 0) return;
    ECG_POINTS.push(...values);
    // Keep a rolling window of the last ECG_HISTORY points
    if (ECG_POINTS.length > ECG_HISTORY) {
      ECG_POINTS.splice(0, ECG_POINTS.length - ECG_HISTORY);
    }
  });
}

// Wait for firebase module to load
window.addEventListener('firebase-ready', startFirebaseListeners);
// Also try immediately in case it already fired
if (window._firebaseDB) startFirebaseListeners();

// ============ SETTINGS ============
function loadSettings() {
  const doc = document.getElementById('doctorNum');
  const care = document.getElementById('caretakerNum');
  if (doc) doc.textContent = localStorage.getItem('doctorNum') || '+91 XXXXXXXXXX';
  if (care) care.textContent = localStorage.getItem('caretakerNum') || '+91 XXXXXXXXXX';
}
loadSettings();

function saveSettings() {
  const doc = document.getElementById('doctorInput').value.trim();
  const care = document.getElementById('caretakerInput').value.trim();
  const name = document.getElementById('patientName').value.trim();
  if (doc) localStorage.setItem('doctorNum', doc);
  if (care) localStorage.setItem('caretakerNum', care);
  if (name) localStorage.setItem('patientName', name);
  loadSettings();
  closeSettings();
  addAlert('✓ Contacts updated successfully', 'green');
}

// ============ MODAL CONTROLS ============
function triggerEmergency() {
  document.getElementById('emergencyModal').classList.add('open');
  addAlert('🚨 EMERGENCY button pressed by user', 'red');
}

function closeModal() {
  document.getElementById('emergencyModal').classList.remove('open');
}

function openSettings() {
  closeModal();
  const doc = localStorage.getItem('doctorNum') || '';
  const care = localStorage.getItem('caretakerNum') || '';
  const name = localStorage.getItem('patientName') || '';
  document.getElementById('doctorInput').value = doc;
  document.getElementById('caretakerInput').value = care;
  document.getElementById('patientName').value = name;
  document.getElementById('settingsModal').classList.add('open');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.remove('open');
}

function callContact(type) {
  const num = type === 'doctor'
    ? (localStorage.getItem('doctorNum') || '')
    : (localStorage.getItem('caretakerNum') || '');

  const clean = num.replace(/\s+/g, '');
  if (!clean || clean.includes('X')) {
    alert('Please configure contact numbers first in Settings.');
    return;
  }
  addAlert(`📞 Calling ${type}: ${num}`, 'orange');
  window.location.href = `tel:${clean}`;
}

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) {
      overlay.classList.remove('open');
    }
  });
});