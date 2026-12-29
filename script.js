// Mission Orbit: Earth to Orbit
// The story is a timeline of phases. Each phase sets data-phase on the stage and
// CSS (style.css) decides what every element does. The telemetry panel follows the
// same timeline, but its numbers come from a real ISRO flight profile.

const stage    = document.getElementById('stage');
const btn      = document.getElementById('launchBtn');
const banner   = document.getElementById('countdown');
const statusEl = document.getElementById('status');
const caption  = document.getElementById('caption');
const steps    = document.querySelectorAll('#steps li');

const tMet = document.getElementById('tMet');
const tAlt = document.getElementById('tAlt');
const tVel = document.getElementById('tVel');
const tKmh = document.getElementById('tKmh');
const tStage = document.getElementById('tStage');
const tLog = document.getElementById('tLog');
const tFact = document.getElementById('tFact');

// ---------------------------------------------------------------------------
// Flight profile: PSLV-C5 (Resourcesat-1, 2003) planned profile published by ISRO.
// [time after lift-off (s), altitude (km), velocity (m/s)]
// Lift-off values (0.027 km, 451.9 m/s) are from ISRO PSLV mission brochures.
// Between published events the panel interpolates linearly, so values in between
// are approximate.
// ---------------------------------------------------------------------------
const PROFILE = [
    [0,       0.027,   451.9],
    [68,      23.230,  1156],
    [90,      41.844,  1609],
    [113.01,  67.353,  1991],
    [157.01,  115.706, 2316],
    [265.73,  244.864, 4153],
    [266.93,  246.531, 4149],
    [522.85,  591.593, 5854],
    [556.5,   626.557, 6768],
    [1017,    826.388, 7426],
    [1084,    827.032, 7440]
];

const EVENTS = [
    [0,       'Lift-off, stage 1 ignition'],
    [68,      '4 ground-lit strap-ons separate'],
    [90,      '2 air-lit strap-ons separate'],
    [113.01,  'Stage 1 separates, stage 2 ignites'],
    [157.01,  'Heat shield separates'],
    [265.73,  'Stage 2 separates'],
    [266.93,  'Stage 3 (HPS3) ignites'],
    [522.85,  'Stage 3 separates'],
    [556.5,   'Stage 4 (PS4) ignites'],
    [1017,    'Stage 4 cut-off, orbit reached'],
    [1084,    'Satellite separation']
];

const MU = 398600.4418;   // Earth's gravitational parameter, km^3/s^2
const RE = 6378.137;      // equatorial radius, km

function sample(t) {
    if (t <= PROFILE[0][0]) return { alt: PROFILE[0][1], vel: PROFILE[0][2] };
    for (let i = 1; i < PROFILE.length; i++) {
        const a = PROFILE[i - 1], b = PROFILE[i];
        if (t <= b[0]) {
            const k = (t - a[0]) / (b[0] - a[0]);
            return { alt: a[1] + (b[1] - a[1]) * k, vel: a[2] + (b[2] - a[2]) * k };
        }
    }
    const last = PROFILE[PROFILE.length - 1];
    return { alt: last[1], vel: last[2] };
}

function stageName(t) {
    if (t < 113.01) return 'Stage 1 (PS1)';
    if (t < 265.73) return 'Stage 2 (PS2)';
    if (t < 522.85) return 'Stage 3 (HPS3)';
    if (t < 556.5)  return 'Coast phase';
    if (t < 1017)   return 'Stage 4 (PS4)';
    return 'In orbit';
}

function fmtTime(t) {
    const sign = t < 0 ? 'T-' : 'T+';
    const s = t < 0 ? Math.ceil(-t) : Math.floor(t);
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${sign}${mm}:${ss}`;
}

// Orbit facts computed from the final altitude (real physics, not hard-coded)
function orbitFact() {
    const alt = PROFILE[PROFILE.length - 1][1];
    const a = RE + alt;
    const period = 2 * Math.PI * Math.sqrt(a ** 3 / MU) / 60;
    const vCirc = Math.sqrt(MU / a);
    return `At ${alt.toFixed(0)} km one orbit takes about ${period.toFixed(0)} min. ` +
           `A circular orbit here needs ${vCirc.toFixed(2)} km/s, matching the flight data.`;
}

// scene = which of the 6 story scenes this phase belongs to (progress bar)
// met = [from, to] mission elapsed time in seconds shown during this phase
const phases = [
    { name: 'ignite', scene: 2, dur: 1800, met: [0, 0], status: 'Ignition',
      banner: '🔥 Ignition!',
      caption: 'Scene 2: main engines are lit. Fire and smoke build up under the rocket.',
      fact: 'Solid rocket motors cannot be switched off once lit, so lift-off must be right.' },
    { name: 'launch', scene: 2, dur: 4600, met: [0, 113.01], status: 'Liftoff',
      banner: '🚀 LIFTOFF!',
      caption: 'Scene 2: the rocket leaves the pad and climbs through the atmosphere.',
      fact: 'Strap-on motors add thrust early in the flight and are dropped when empty.' },
    { name: 'stage', scene: 3, dur: 6500, met: [113.01, 1017], status: 'Stage 1 Detached',
      banner: 'Stage 1 Detached',
      caption: 'Scene 3: the empty first stage falls away. The lighter rocket accelerates.',
      fact: 'Dropping empty stages means the engines no longer push dead weight. Time is sped up here.' },
    { name: 'orbit', scene: 4, dur: 6000, met: [1017, 1084], status: 'Orbit Achieved ✅',
      banner: 'Orbit Achieved ✅',
      caption: 'Scene 4: the rocket circles the Earth at orbital speed.',
      fact: 'Orbit is not "no gravity". The rocket keeps falling around the Earth and keeps missing it.' },
    { name: 'deploy', scene: 5, dur: 6000, met: [1084, 1130], status: 'Deploying Satellite',
      banner: 'Satellite Deployment',
      caption: 'Scene 5: the fairing opens and the satellite is released.',
      fact: 'The satellite separates from the last stage at a time set before launch.' },
    { name: 'comm', scene: 6, dur: 0, met: [1130, 1130], status: 'Communication Established 📡',
      banner: 'Communication Established',
      caption: 'Scene 6: signals flow between Earth and the satellite. Mission complete!',
      fact: null }   // filled with orbitFact()
];

const FACT_PAD = 'The pad is at Sriharikota, yet the rocket already moves at about 452 m/s because Earth rotates.';

let finished = false;
let met = -10;
let phaseIdx = -1;
let phaseStart = 0;
let logged = 0;

// ---- Stars ----
(function makeStars() {
    const box = document.getElementById('stars');
    for (let i = 0; i < 90; i++) {
        const s = document.createElement('div');
        const size = 1 + Math.random() * 2.5;
        s.className = 'star';
        s.style.cssText =
            `left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
            `width:${size}px;height:${size}px;` +
            `animation-delay:${(Math.random() * 2).toFixed(2)}s;` +
            `animation-duration:${(1.5 + Math.random() * 2).toFixed(2)}s`;
        box.appendChild(s);
    }
})();

// ---- Telemetry ----
function addLog(t, text) {
    const li = document.createElement('li');
    li.innerHTML = `<time>${fmtTime(t)}</time><span>${text}</span>`;
    tLog.prepend(li);
    while (tLog.children.length > 6) tLog.lastChild.remove();
}

function renderTelemetry() {
    while (logged < EVENTS.length && met >= EVENTS[logged][0]) {
        addLog(EVENTS[logged][0], EVENTS[logged][1]);
        logged++;
    }
    const s = sample(met);
    tMet.textContent = fmtTime(met);
    tAlt.textContent = s.alt.toFixed(1);
    tVel.textContent = Math.round(s.vel).toLocaleString('en-US');
    tKmh.textContent = Math.round(s.vel * 3.6).toLocaleString('en-US') + ' km/h';
    tStage.textContent = stageName(met);
}

function frame(now) {
    const p = phases[phaseIdx];
    if (p) {
        if (p.dur) {
            const k = Math.min(1, (now - phaseStart) / p.dur);
            met = p.met[0] + (p.met[1] - p.met[0]) * k;
        } else {
            met = p.met[0] + (now - phaseStart) / 1000;   // mission clock keeps running
        }
    }
    renderTelemetry();
    requestAnimationFrame(frame);
}

// ---- Story helpers ----
function setScene(n) {
    steps.forEach((li, i) => {
        li.classList.toggle('done', i < n);
        if (i === n - 1) {
            li.setAttribute('aria-current', 'step');
        } else {
            li.removeAttribute('aria-current');
        }
    });
}

function showBanner(text) {
    banner.textContent = text;
    banner.classList.remove('pop');
    void banner.offsetWidth;          // restart the animation
    banner.classList.add('pop');
}

function playFrom(i) {
    const p = phases[i];
    phaseIdx = i;
    phaseStart = performance.now();
    stage.dataset.phase = p.name;
    statusEl.textContent = 'Status: ' + p.status;
    caption.textContent = p.caption;
    tFact.textContent = p.fact || orbitFact();
    showBanner(p.banner);
    setScene(p.scene);

    if (p.dur) {
        setTimeout(() => playFrom(i + 1), p.dur);
    } else {
        finished = true;
        btn.textContent = 'Replay Mission';
        btn.disabled = false;
    }
}

function startCountdown() {
    btn.disabled = true;
    statusEl.textContent = 'Status: Countdown';
    caption.textContent = 'Scene 1: Mission Control is running the final checks.';
    setScene(1);

    let count = 10;
    met = -count;
    banner.textContent = 'T - ' + count;

    const timer = setInterval(() => {
        count--;
        met = -count;
        if (count > 0) {
            banner.textContent = 'T - ' + count;
        } else {
            clearInterval(timer);
            playFrom(0);
        }
    }, 1000);
}

function resetMission() {
    stage.classList.add('resetting');
    stage.dataset.phase = 'control';
    void stage.offsetWidth;
    stage.classList.remove('resetting');
    finished = false;
    phaseIdx = -1;
    met = -10;
    logged = 0;
    tLog.innerHTML = '';
    tFact.textContent = FACT_PAD;
    btn.textContent = 'Launch Mission';
    banner.textContent = 'Ready for Launch';
    statusEl.textContent = 'Status: Preparing';
    caption.textContent = 'Mission Control: all systems are ready. Press the button to start the countdown.';
    setScene(0);
}

btn.addEventListener('click', () => {
    if (finished) resetMission();
    startCountdown();
});

tFact.textContent = FACT_PAD;
requestAnimationFrame(frame);
