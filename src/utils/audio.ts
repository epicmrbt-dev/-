// Synthesize retro-style sound effects and background music using Web Audio API.
// This is client-side only and has no external dependencies.

class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmOn: boolean = true;
  private sfxOn: boolean = true;
  private bgmInterval: any = null;
  private bgmNode: OscillatorNode | null = null;
  private bgmGain: GainNode | null = null;
  private currentStep: number = 0;
  private stageIndex: number = 0;

  // Lazily initialize audio context on user interaction
  private init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setSettings(bgmOn: boolean, sfxOn: boolean) {
    this.bgmOn = bgmOn;
    this.sfxOn = sfxOn;
    if (!bgmOn) {
      this.stopBGM();
    } else {
      this.startBGM(this.stageIndex);
    }
  }

  // --- Background Music Player (Procedural Synth) ---
  startBGM(stageIndex: number = 0) {
    this.stageIndex = stageIndex;
    if (!this.bgmOn) return;
    this.init();
    if (!this.ctx) return;

    if (this.bgmInterval) {
      return; // Already playing
    }

    // Melodies for different stages (Notes: [Freq, duration-multiplier])
    // C Major pentatonic for grassland/forest, minor for nether, end, etc.
    const getChords = (stage: number) => {
      switch (stage) {
        case 0: // Grassland (Peaceful C-F-G-Am)
          return [
            [261.63, 329.63, 392.00], // C
            [349.23, 440.00, 261.63], // F
            [392.00, 493.88, 293.66], // G
            [220.00, 261.63, 329.63], // Am
          ];
        case 1: // Forest (F-G-Em-Am)
          return [
            [349.23, 440.00, 523.25], // F
            [392.00, 493.88, 587.33], // G
            [329.63, 392.00, 493.88], // Em
            [440.00, 523.25, 659.25], // Am
          ];
        case 2: // Snow (Cmaj7-Am-Dm7-G)
          return [
            [261.63, 329.63, 493.88], // Cmaj7
            [220.00, 261.63, 392.00], // Am7
            [293.66, 349.23, 440.00], // Dm
            [392.00, 493.88, 587.33], // G
          ];
        case 3: // Desert (Phrygian/Middle Eastern-ish or G-C-D)
          return [
            [293.66, 349.23, 415.30], // D dim / exotic
            [220.00, 277.18, 329.63], // A
            [293.66, 369.99, 440.00], // D
            [329.63, 415.30, 493.88], // E
          ];
        case 4: // Nether (Dark E minor, flat fifths)
          return [
            [164.81, 196.00, 233.08], // Em (dim 5th)
            [174.61, 220.00, 261.63], // F
            [164.81, 207.65, 246.94], // E major (spooky)
            [130.81, 164.81, 196.00], // C
          ];
        case 5: // End (Spacey, mysterious, slow)
          return [
            [220.00, 311.13, 392.00], // Adim7
            [196.00, 277.18, 349.23], // Gdim7
            [146.83, 220.00, 293.66], // Dm
            [110.00, 164.81, 220.00], // Am
          ];
        default:
          return [[261.63, 329.63, 392.00]];
      }
    };

    this.currentStep = 0;
    this.bgmInterval = setInterval(() => {
      try {
        if (!this.ctx || this.ctx.state === 'suspended') return;
        
        const chords = getChords(this.stageIndex);
        const chordIndex = Math.floor(this.currentStep / 8) % chords.length;
        const currentChord = chords[chordIndex];
        
        const noteIndex = this.currentStep % 8;
        
        // Let's play a bass note on step 0 and 4, and arpeggiate notes on other steps
        let freq = currentChord[noteIndex % currentChord.length];
        
        if (noteIndex === 0) {
          // Play a deep bass note (2 octaves down)
          this.playBgmNote(freq / 4, 0.4, 'triangle');
        } else if (noteIndex === 4) {
          this.playBgmNote(freq / 2, 0.3, 'triangle');
        } else if (noteIndex % 2 === 0) {
          // Melody note
          this.playBgmNote(freq, 0.15, 'sine');
        } else if (noteIndex === 7 && Math.random() > 0.4) {
          // Soft decorative note (1 octave up)
          this.playBgmNote(freq * 2, 0.08, 'sine');
        }

        this.currentStep++;
      } catch (e) {
        console.error("BGM playback error", e);
      }
    }, 220); // Tempo: 136 bpm approx
  }

  private playBgmNote(freq: number, duration: number, type: 'sine' | 'triangle' | 'sawtooth') {
    if (!this.ctx || !this.bgmOn) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0.015, this.ctx.currentTime); // keep BGM very quiet and pleasant
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  // --- Sound Effects Player ---

  // Coin sound for emeralds
  playEmerald() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    
    // Quick double note (B5 -> E6)
    const osc1 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(987.77, now); // B5
    osc1.frequency.setValueAtTime(1318.51, now + 0.08); // E6
    
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    
    osc1.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc1.start(now);
    osc1.stop(now + 0.35);
  }

  // Arrow shoot
  playArrow() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.12);
    
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Melee attack (slash)
  playSlash() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(50, now + 0.1);
    
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Thud / hit sound (when damage is dealt to enemies or allies)
  playHit() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Heal sound
  playHeal() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    
    // Upwards sine sweep
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.3);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.4);
  }

  // Golem punch or explosion (Ravager headbutt)
  playExplosion() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.linearRampToValueAtTime(10, now + 0.4);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.5);
  }

  // Magic spell (Evoker stun)
  playEvokerSpell() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(440, now);
    osc1.frequency.linearRampToValueAtTime(220, now + 0.4);
    
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(450, now);
    osc2.frequency.linearRampToValueAtTime(210, now + 0.4);
    
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);
  }

  // Buff Sound
  playBuff() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.setValueAtTime(300, now + 0.08);
    osc.frequency.setValueAtTime(450, now + 0.16);
    osc.frequency.setValueAtTime(675, now + 0.24);
    
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.4);
  }

  // Purchase/Upgrade
  playUpgrade() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, now); // E4
    osc.frequency.setValueAtTime(440, now + 0.08); // A4
    osc.frequency.setValueAtTime(554.37, now + 0.16); // C#5
    osc.frequency.setValueAtTime(659.25, now + 0.24); // E5
    
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.45);
  }

  // Skill Activate sound
  playSkill() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.6);
    
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.7);
  }

  // Game over melancholic sweep
  playGameOver() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    
    const freqs = [196.00, 164.81, 130.81, 98.00]; // G3 - E3 - C3 - G2
    freqs.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.15);
      osc.connect(gain);
      osc.start(now + idx * 0.15);
      osc.stop(now + 1.2);
    });
    
    gain.connect(this.ctx.destination);
  }

  // Game Clear fan-fare
  playGameClear() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    
    const freqs = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major arpeggio going up
    freqs.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      osc.connect(gain);
      osc.start(now + idx * 0.1);
      osc.stop(now + 1.5);
    });
    
    gain.connect(this.ctx.destination);
  }
}

export const audio = new SoundManager();
