// ==========================================================================
// 1. Dynamic Canvas Particle System
// ==========================================================================

const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

let particles = [];
let emberStreamInterval = null;
let emberSourceX = 0;
let emberSourceY = 0;

// Set canvas dimensions
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
  constructor(x, y, type = 'star') {
    this.x = x;
    this.y = y;
    this.type = type;
    
    if (type === 'star') {
      // Background star: slow drift, sparkles
      this.vx = (Math.random() - 0.5) * 0.2;
      this.vy = -Math.random() * 0.3 - 0.1;
      this.size = Math.random() * 2 + 0.5;
      this.alpha = Math.random() * 0.5 + 0.2;
      this.sparkleSpeed = Math.random() * 0.02 + 0.005;
      this.color = `hsl(260, 40%, ${80 + Math.random() * 20}%)`;
    } else if (type === 'spark') {
      // Confetti burst spark
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed - Math.random() * 3; // slight upward bias
      this.size = Math.random() * 4 + 2;
      this.alpha = 1.0;
      this.decay = Math.random() * 0.015 + 0.01;
      this.gravity = 0.15;
      this.drag = 0.95;
      
      const hues = [43, 330, 275, 185]; // Gold, Rose, Purple, Cyan
      const randomHue = hues[Math.floor(Math.random() * hues.length)];
      this.color = `hsl(${randomHue}, 90%, 65%)`;
    } else if (type === 'ember') {
      // Candle/wishing well rising ember
      this.vx = (Math.random() - 0.5) * 1.5;
      this.vy = -Math.random() * 2 - 1.5;
      this.size = Math.random() * 3 + 2;
      this.alpha = 1.0;
      this.decay = Math.random() * 0.008 + 0.006;
      this.swaySpeed = Math.random() * 0.05 + 0.02;
      this.swayAmount = Math.random() * 0.8 + 0.2;
      this.swayOffset = Math.random() * Math.PI * 2;
      
      // Warm tones: Gold to Amber to Red-orange
      const hue = 25 + Math.random() * 25; // 25-50 range
      this.color = `hsl(${hue}, 95%, 60%)`;
    }
  }

  update() {
    if (this.type === 'star') {
      this.x += this.vx;
      this.y += this.vy;
      // Wrap around screen
      if (this.y < 0) this.y = canvas.height;
      if (this.x < 0) this.x = canvas.width;
      if (this.x > canvas.width) this.x = 0;
      
      // Sparkle pulse
      this.alpha += this.sparkleSpeed;
      if (this.alpha > 0.8 || this.alpha < 0.1) {
        this.sparkleSpeed = -this.sparkleSpeed;
      }
    } else if (this.type === 'spark') {
      this.vx *= this.drag;
      this.vy *= this.drag;
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.alpha -= this.decay;
    } else if (this.type === 'ember') {
      this.y += this.vy;
      // Horizontal sway
      this.x += this.vx + Math.sin(Date.now() * this.swaySpeed + this.swayOffset) * this.swayAmount;
      this.alpha -= this.decay;
    }
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.shadowBlur = this.type !== 'star' ? this.size * 2 : 0;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;
    
    ctx.beginPath();
    if (this.type === 'star') {
      // Draw 4-point star for premium look
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    } else if (this.type === 'spark') {
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    } else if (this.type === 'ember') {
      // Draw glowing diamond/lantern shape
      ctx.moveTo(this.x, this.y - this.size);
      ctx.lineTo(this.x + this.size, this.y);
      ctx.lineTo(this.x, this.y + this.size);
      ctx.lineTo(this.x - this.size, this.y);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }
}

// Populate background stars
for (let i = 0; i < 80; i++) {
  particles.push(new Particle(Math.random() * canvas.width, Math.random() * canvas.height, 'star'));
}

// Spawn sparkles burst at specific location
function triggerBurst(x, y, count = 120) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, 'spark'));
  }
}

// Spawn continuous stream of candle embers
function spawnEmber(x, y) {
  particles.push(new Particle(x, y, 'ember'));
}

// Main animation loop
function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  particles.forEach(p => {
    p.update();
    p.draw();
  });
  
  // Filter out dead particles
  particles = particles.filter(p => p.alpha > 0 || p.type === 'star');
  
  // Maintain background star count
  while (particles.filter(p => p.type === 'star').length < 80) {
    particles.push(new Particle(Math.random() * canvas.width, canvas.height, 'star'));
  }
  
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);


// ==========================================================================
// 2. Synthesized Audio System (Web Audio API)
// ==========================================================================

let audioCtx = null;
let masterGain = null;
let delayNode = null;
let ambientPadOsc1 = null;
let ambientPadOsc2 = null;
let ambientLfo = null;
let chimeTimer = null;
let isMuted = true;

function initAudio() {
  if (audioCtx) return;
  
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContextClass();
  
  // Master Gain Node
  masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime); // start silent
  masterGain.connect(audioCtx.destination);
  
  // Feedback Delay node for echoing chimes
  delayNode = audioCtx.createDelay(1.0);
  delayNode.delayTime.value = 0.45;
  const feedback = audioCtx.createGain();
  feedback.gain.value = 0.4;
  
  delayNode.connect(feedback);
  feedback.connect(delayNode);
  delayNode.connect(masterGain);
  
  // Build Ambient Synth Pad (Two detuned triangle waves)
  ambientPadOsc1 = audioCtx.createOscillator();
  ambientPadOsc2 = audioCtx.createOscillator();
  const padGain1 = audioCtx.createGain();
  const padGain2 = audioCtx.createGain();
  const padFilter = audioCtx.createBiquadFilter();
  
  ambientPadOsc1.type = 'triangle';
  ambientPadOsc1.frequency.setValueAtTime(110, audioCtx.currentTime); // A2
  
  ambientPadOsc2.type = 'triangle';
  ambientPadOsc2.frequency.setValueAtTime(165.5, audioCtx.currentTime); // Detuned E3
  
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(250, audioCtx.currentTime);
  
  padGain1.gain.setValueAtTime(0.08, audioCtx.currentTime);
  padGain2.gain.setValueAtTime(0.05, audioCtx.currentTime);
  
  // Connect pad
  ambientPadOsc1.connect(padGain1);
  ambientPadOsc2.connect(padGain2);
  padGain1.connect(padFilter);
  padGain2.connect(padFilter);
  padFilter.connect(masterGain);
  
  // LFO to gently oscillate pad volume
  ambientLfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  ambientLfo.frequency.setValueAtTime(0.12, audioCtx.currentTime); // very slow oscillation
  lfoGain.gain.setValueAtTime(0.02, audioCtx.currentTime);
  
  ambientLfo.connect(lfoGain);
  lfoGain.connect(padFilter.frequency); // modulate lowpass filter cutoff
  
  // Start nodes
  ambientPadOsc1.start();
  ambientPadOsc2.start();
  ambientLfo.start();
  
  // Start the background chime scheduling loop
  scheduleNextChime();
}

// Magical Random Wind Chime Generator
function playRandomChime() {
  if (!audioCtx || isMuted) return;
  
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sine';
  // Pentatonic scale chime frequencies in Hz (A5, C6, D6, E6, G6, A6)
  const freqs = [880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00];
  const freq = freqs[Math.floor(Math.random() * freqs.length)];
  
  osc.frequency.setValueAtTime(freq, now);
  
  // Fast attack, slow exponential decay
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.1, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
  
  osc.connect(gain);
  gain.connect(delayNode);
  gain.connect(masterGain);
  
  osc.start(now);
  osc.stop(now + 2.0);
}

function scheduleNextChime() {
  const delay = Math.random() * 3000 + 2000; // random interval 2s-5s
  chimeTimer = setTimeout(() => {
    playRandomChime();
    scheduleNextChime();
  }, delay);
}

// Interaction Sounds
function playEnvelopeOpenSound() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  
  // Arpeggio sound
  const baseFreqs = [220, 277.18, 329.63, 440, 554.37, 659.25, 880];
  baseFreqs.forEach((freq, index) => {
    const time = now + index * 0.07;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.5);
    
    osc.connect(gain);
    gain.connect(delayNode);
    gain.connect(masterGain);
    
    osc.start(time);
    osc.stop(time + 0.6);
  });
}

function playTabClickSound() {
  if (!audioCtx || isMuted) return;
  const now = audioCtx.currentTime;
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(587.33, now); // D5
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.08); // slide up to A5
  
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  osc.start(now);
  osc.stop(now + 0.4);
}

function playCandleLightSound() {
  if (!audioCtx || isMuted) return;
  const now = audioCtx.currentTime;
  
  // Low resonant frequency rising swell
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(660, now + 1.2);
  
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  osc.start(now);
  osc.stop(now + 1.6);
}

function playCandleSustainSound() {
  if (!audioCtx || isMuted) return null;
  const now = audioCtx.currentTime;
  
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(440, now); // A4 frequency
  
  // Add mild vibrato
  const vibrato = audioCtx.createOscillator();
  const vibratoGain = audioCtx.createGain();
  vibrato.frequency.value = 6; // 6Hz frequency modulation
  vibratoGain.gain.value = 4; // depth of modulation
  vibrato.connect(vibratoGain);
  vibratoGain.connect(osc.frequency);
  
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.03, now + 0.2);
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  vibrato.start();
  osc.start();
  
  return { osc, vibrato, gain };
}

// Fade Audio volume in or out (mute toggle)
function toggleMute() {
  isMuted = !isMuted;
  
  if (audioCtx) {
    const targetGain = isMuted ? 0.0001 : 1.0;
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(targetGain, audioCtx.currentTime + 0.8);
  }
  
  const disc = document.getElementById('music-toggle-btn');
  const label = document.getElementById('music-label');
  
  if (isMuted) {
    disc.classList.remove('playing');
    label.textContent = "Ambience: Off";
  } else {
    disc.classList.add('playing');
    label.textContent = "Ambience: On";
  }
}


// ==========================================================================
// 3. UI Interactions & Screen Transitions
// ==========================================================================

const envelopeWrapper = document.getElementById('envelope-wrapper');
const envelopeScreen = document.getElementById('envelope-screen');
const cardScreen = document.getElementById('card-screen');
const musicToggleBtn = document.getElementById('music-toggle-btn');

// Envelope Unlock Event Handler
envelopeWrapper.addEventListener('click', (e) => {
  if (envelopeWrapper.classList.contains('envelope-opened')) return;
  
  envelopeWrapper.classList.add('envelope-opened');
  document.getElementById('envelope-hint').style.opacity = '0';
  
  // Get center point of seal for sparkle explosion
  const sealRect = document.getElementById('envelope-seal').getBoundingClientRect();
  const burstX = sealRect.left + sealRect.width / 2;
  const burstY = sealRect.top + sealRect.height / 2;
  
  // Initialize dynamic Web Audio API on click
  initAudio();
  isMuted = false;
  
  // Fade in audio and play greeting swell
  masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
  masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(1.0, audioCtx.currentTime + 1.0);
  
  playEnvelopeOpenSound();
  
  // Trigger particle explosion
  triggerBurst(burstX, burstY, 150);
  
  // Set playing status of disc
  document.getElementById('music-toggle-btn').classList.add('playing');
  document.getElementById('music-label').textContent = "Ambience: On";
  
  // Animate main card screen sliding up
  setTimeout(() => {
    envelopeScreen.classList.add('hidden');
    cardScreen.classList.add('visible');
    
    // Trigger celebratory scatter sparks again above the card
    const cardRect = cardScreen.getBoundingClientRect();
    triggerBurst(cardRect.left + cardRect.width / 2, cardRect.top + 50, 80);
  }, 1200);
});

// Ambience Floating Mute Controller Button
musicToggleBtn.addEventListener('click', () => {
  // If clicked before envelope opening, initialize and play
  if (!audioCtx) {
    initAudio();
  }
  toggleMute();
});


// Tab Navigation Mechanism
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetTabId = btn.getAttribute('data-tab');
    
    // Remove active state from current items
    document.querySelector('.tab-btn.active').classList.remove('active');
    document.querySelector('.tab-content.active').classList.remove('active');
    
    // Set active status to clicked items
    btn.classList.add('active');
    const targetTab = document.getElementById(targetTabId);
    targetTab.classList.add('active');
    
    // Play interaction sound
    playTabClickSound();
    
    // Trigger tab-specific visual effect
    const tabRect = targetTab.getBoundingClientRect();
    triggerBurst(tabRect.left + tabRect.width / 2, tabRect.top + 30, 20);
  });
});


// 3D flip card toggle (Accessible tap support for mobile screens)
const flipCards = document.querySelectorAll('.flip-card');
flipCards.forEach(card => {
  card.addEventListener('click', () => {
    card.classList.toggle('flipped');
    playTabClickSound();
  });
});


// ==========================================================================
// 4. Wishing Well Interactivity
// ==========================================================================

const candleInteractive = document.getElementById('candle-interactive');
const wishTriggerBtn = document.getElementById('wish-trigger-btn');
const candleFlame = document.getElementById('candle-flame');
const candleHalo = document.getElementById('candle-halo');

let candleAudioInstance = null;

function lightCandle() {
  if (candleFlame.classList.contains('lit')) return;
  
  // Lit candle visuals
  candleFlame.classList.add('lit');
  candleHalo.classList.add('lit');
  
  // Synthesize sound effects
  playCandleLightSound();
  candleAudioInstance = playCandleSustainSound();
  
  // Disable button while wish takes off
  wishTriggerBtn.textContent = "Your wish is floating...";
  wishTriggerBtn.classList.add('disabled');
  
  // Get flame position relative to window for particle emitter location
  const flameRect = candleFlame.getBoundingClientRect();
  emberSourceX = flameRect.left + flameRect.width / 2;
  emberSourceY = flameRect.top + flameRect.height / 2;
  
  // Trigger a heavy spark burst at candle top
  triggerBurst(emberSourceX, emberSourceY, 50);
  
  // Start continuous stream of glowing warm embers rising upwards
  emberStreamInterval = setInterval(() => {
    spawnEmber(emberSourceX + (Math.random() - 0.5) * 10, emberSourceY);
  }, 100);
  
  // Wait 5 seconds, then fade out candle and reactivate wishes
  setTimeout(() => {
    // Stop emitter loop
    clearInterval(emberStreamInterval);
    
    // Extinguish candle visuals
    candleFlame.classList.remove('lit');
    candleHalo.classList.remove('lit');
    
    // Stop sustain tone if running
    if (candleAudioInstance) {
      const now = audioCtx.currentTime;
      candleAudioInstance.gain.gain.cancelScheduledValues(now);
      candleAudioInstance.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      
      const osc = candleAudioInstance.osc;
      const vibrato = candleAudioInstance.vibrato;
      setTimeout(() => {
        try {
          osc.stop();
          vibrato.stop();
        } catch(e) {}
      }, 600);
      candleAudioInstance = null;
    }
    
    // Reactivate controls
    wishTriggerBtn.textContent = "Make a Wish";
    wishTriggerBtn.classList.remove('disabled');
  }, 5000);
}

candleInteractive.addEventListener('click', lightCandle);
wishTriggerBtn.addEventListener('click', lightCandle);
