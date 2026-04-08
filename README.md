# 🏥 HealthWatch — Patient Monitoring System

A real-time patient health monitoring dashboard connected to ESP32 + Firebase.

---

## 📦 Features
- **Real-time vitals**: Heart Rate, SpO₂, Temperature, Accelerometer
- **Live ECG waveform** from ESP32
- **Fall detection alerts**
- **Emergency button** that calls Doctor / Caretaker directly from your phone
- **Alert log** with timestamped entries
- **Full report page** with detailed vitals table
- Works on **any WiFi network** — no WiFi lock-in

---

## 🚀 Setup & Run Locally

### 1. Install Node.js
Download from: https://nodejs.org (choose LTS version)

### 2. Install dependencies
```bash
cd healthwatch
npm install
```

### 3. Start the app
```bash
npm start
```

### 4. Open in browser
Go to: **http://localhost:3000**

---

## 🌐 Deploy to Render (FREE — works on any WiFi)

1. Push this folder to a GitHub repo
2. Go to https://render.com and sign up
3. Click **New → Web Service**
4. Connect your GitHub repo
5. Settings:
   - **Build command**: `npm install`
   - **Start command**: `node server.js`
   - **Environment**: Node
6. Click **Deploy** — you'll get a public URL like `https://healthwatch.onrender.com`

---

## 📱 Emergency Call Feature
- Tap the **EMERGENCY** button on the dashboard
- Click **⚙ Configure Contacts** to set Doctor & Caretaker phone numbers
- Numbers are saved locally on your device
- On mobile, tapping "📞 Call" will directly initiate a phone call

---

## 📁 Project Structure
```
healthwatch/
├── server.js          # Express server
├── package.json
├── .env               # Port config
└── public/
    ├── index.html     # Main dashboard
    ├── patient.html   # Full report page
    ├── css/
    │   ├── style.css
    │   └── patient.css
    └── js/
        ├── firebase-config.js   # Firebase setup
        ├── app.js               # Dashboard logic
        └── patient.js           # Report page logic
```

---

## 🔧 ESP32 Data Structure (Firebase)
Your ESP32 already writes to `/patient/` with:
- `heart_rate` — BPM
- `spo2` — SpO₂ %
- `temperature` — °C
- `accel_x/y/z` — accelerometer
- `fall_alert` — 0 or 1
- `health_status` — text description
- `ecg` — comma-separated ADC values
- `ecg_timestamp` — Unix timestamp
- `timestamp` — Unix timestamp
