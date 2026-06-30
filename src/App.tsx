import React, { useState, useEffect, useRef } from 'react';
import MainMenu from './components/MainMenu';
import GameCanvas from './components/GameCanvas';
import GameUI from './components/GameUI';
import { STAGES, MapData } from './utils/maps';
import { audio } from './utils/audio';
import {
  Difficulty,
  GameStats,
  Villager,
  Enemy,
  Projectile,
  Particle,
  HighScore,
  GameSettings,
  VillagerType,
  EnemyType,
  SavedGame
} from './types';

// Standard base stats for units
const CELL_SIZE = 50;
const BASE_VILLAGER_STATS = {
  farmer: { maxHp: 80, atk: 0, range: 0, cooldown: 6000 },
  archer: { maxHp: 100, atk: 18, range: 160, cooldown: 1200 },
  swordsman: { maxHp: 180, atk: 25, range: 45, cooldown: 800 },
  blacksmith: { maxHp: 120, atk: 0, range: 90, cooldown: 1000 },
  cleric: { maxHp: 100, atk: 20, range: 120, cooldown: 1500 },
  golem: { maxHp: 1200, atk: 60, range: 60, cooldown: 1800 }
};

export default function App() {
  // Navigation View
  const [view, setView] = useState<'menu' | 'game'>('menu');

  // React State (primarily for rendering overlays & HUD UI)
  const [stats, setStats] = useState<GameStats>({
    lives: 20,
    maxLives: 20,
    emeralds: 200,
    score: 0,
    kills: 0,
    wave: 0,
    difficulty: 'normal',
    stageIndex: 0,
    isGameOver: false,
    isGameClear: false,
    isPaused: false,
    activeSkills: {
      rallyTimer: 0,
      golemTimer: 0,
      rushTimer: 0
    }
  });

  const [settings, setSettings] = useState<GameSettings>({
    bgmOn: true,
    sfxOn: true,
    showRanges: true
  });

  const [highScores, setHighScores] = useState<HighScore[]>([]);
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(false);

  // Interaction State
  const [placingType, setPlacingType] = useState<VillagerType | null>(null);
  const [selectedVillager, setSelectedVillager] = useState<Villager | null>(null);
  const [mouseGrid, setMouseGrid] = useState<{ x: number; y: number } | null>(null);
  const [tempGolemActive, setTempGolemActive] = useState<boolean>(false);

  // Skill states (React tracking)
  const [skillCooldowns, setSkillCooldowns] = useState({
    rally: 0,
    golem: 0,
    heal: 0,
    rush: 0
  });
  const [skillActiveDurations, setSkillActiveDurations] = useState({
    rally: 0,
    rush: 0
  });

  // Wave queue and timer tracking
  const [waveInProgress, setWaveInProgress] = useState<boolean>(false);
  const [waveCooldown, setWaveCooldown] = useState<number>(10);

  // --- 60FPS Physics Simulation REFS ---
  const refVillagers = useRef<Villager[]>([]);
  const refEnemies = useRef<Enemy[]>([]);
  const refProjectiles = useRef<Projectile[]>([]);
  const refParticles = useRef<Particle[]>([]);
  const refStats = useRef<GameStats>({ ...stats });
  
  // Audio settings synchronized with ref for direct sound engine callbacks
  const refSettings = useRef<GameSettings>({ ...settings });

  // Wave Spawning Queue
  const refSpawnQueue = useRef<EnemyType[]>([]);
  const refSpawnTimer = useRef<number>(0);
  const refWaveInProgress = useRef<boolean>(false);
  const refWaveCooldown = useRef<number>(10); // Auto-starts next wave in 10s

  // Skill timers (synced with physics tick)
  const refSkillCooldowns = useRef({ rally: 0, golem: 0, heal: 0, rush: 0 });
  const refSkillActiveDurations = useRef({ rally: 0, rush: 0 });

  // Animation Loop Handle
  const loopRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  
  // Unique ID Counter
  const idCounter = useRef<number>(0);
  const nextId = (prefix: string) => `${prefix}_${idCounter.current++}`;

  // Current Stage theme colors & data
  const currentStage = STAGES[stats.stageIndex];

  // --- INITIALIZATION & LOCALSTORAGE ---
  useEffect(() => {
    // 1. Load Settings
    const savedSettings = localStorage.getItem('village_defense_settings');
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      setSettings(parsed);
      refSettings.current = parsed;
      audio.setSettings(parsed.bgmOn, parsed.sfxOn);
    }

    // 2. Load High Scores
    const savedScores = localStorage.getItem('village_defense_high_scores');
    if (savedScores) {
      setHighScores(JSON.parse(savedScores));
    }

    // 3. Check for Saved Game State
    const savedGame = localStorage.getItem('village_defense_save');
    if (savedGame) {
      setHasSavedGame(true);
    }
  }, []);

  // Save Settings helper
  const updateSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
    refSettings.current = newSettings;
    localStorage.setItem('village_defense_settings', JSON.stringify(newSettings));
  };

  // --- SAVE GAME STATE TO LOCAL STORAGE ---
  const saveGameState = () => {
    if (refStats.current.isGameOver || refStats.current.isGameClear) {
      localStorage.removeItem('village_defense_save');
      setHasSavedGame(false);
      return;
    }

    const stateToSave: SavedGame = {
      stats: refStats.current,
      villagers: refVillagers.current,
      enemies: refEnemies.current,
      projectiles: refProjectiles.current,
      waveInProgress: refWaveInProgress.current,
      waveCooldown: refWaveCooldown.current,
      savedAt: new Date().toISOString()
    };

    localStorage.setItem('village_defense_save', JSON.stringify(stateToSave));
    setHasSavedGame(true);
  };

  // --- MAIN LOOP RUNNER (60FPS) ---
  const startGameLoop = () => {
    if (loopRef.current) return;
    lastTimeRef.current = performance.now();
    loopRef.current = requestAnimationFrame(gameLoop);
  };

  const stopGameLoop = () => {
    if (loopRef.current) {
      cancelAnimationFrame(loopRef.current);
      loopRef.current = null;
    }
  };

  const gameLoop = (time: number) => {
    let deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    // Throttle giant frame spikes
    if (deltaTime > 100) deltaTime = 16.66;

    // Only update if not paused and game not over
    const speedMult = refStats.current.isPaused ? 0 : refStats.current.speedMultiplier;
    const updateTime = deltaTime * speedMult;

    if (speedMult > 0 && !refStats.current.isGameOver && !refStats.current.isGameClear) {
      updatePhysics(updateTime);
    }

    // Keep particles animated even during pause for beautiful visual effects
    if (!refStats.current.isPaused) {
      updateParticlesOnly(deltaTime);
    }

    // Periodically sync details to React UI (every 10 frames approx)
    if (Math.random() < 0.1) {
      syncStateToReactUI();
    }

    loopRef.current = requestAnimationFrame(gameLoop);
  };

  // --- SYNC REFS TO REACT STATE (THROTTLED) ---
  const syncStateToReactUI = () => {
    setStats({ ...refStats.current });
    setWaveInProgress(refWaveInProgress.current);
    setWaveCooldown(refWaveCooldown.current);
    
    setSkillCooldowns({
      rally: refSkillCooldowns.current.rally,
      golem: refSkillCooldowns.current.golem,
      heal: refSkillCooldowns.current.heal,
      rush: refSkillCooldowns.current.rush
    });

    setSkillActiveDurations({
      rally: refSkillActiveDurations.current.rally,
      rush: refSkillActiveDurations.current.rush
    });

    // Sync selected villager HP bar / level changes in real-time
    if (selectedVillager) {
      const match = refVillagers.current.find(v => v.id === selectedVillager.id);
      if (match) {
        setSelectedVillager({ ...match });
      } else {
        setSelectedVillager(null); // was defeated
      }
    }
  };

  // --- PHYSICS SIMULATION TICK ---
  const updatePhysics = (dt: number) => {
    const dtSeconds = dt / 1000;

    // 1. Decrement tactical skill active timers and cooldowns
    updateSkillTimers(dtSeconds);

    // 2. Wave auto-countdown
    if (!refWaveInProgress.current) {
      if (refWaveCooldown.current > 0) {
        refWaveCooldown.current -= dtSeconds;
        if (refWaveCooldown.current <= 0) {
          refWaveCooldown.current = 0;
          startNextWave();
        }
      }
    }

    // 3. Enemy Spawning Scheduler
    if (refWaveInProgress.current && refSpawnQueue.current.length > 0) {
      refSpawnTimer.current += dt;
      // Spawn interval based on difficulty and wave progress
      const spawnInterval = 1800; 
      if (refSpawnTimer.current >= spawnInterval) {
        refSpawnTimer.current = 0;
        spawnNextEnemy();
      }
    }

    // 4. Update Blacksmith Buffs (Support scanning)
    // Clear bonuses first, then apply from active blacksmiths
    refVillagers.current.forEach(v => {
      v.buffAtkBonus = 0;
    });
    refVillagers.current.forEach(smith => {
      if (smith.type === 'blacksmith' && smith.state !== 'stunned') {
        const buffPct = 0.25 + (smith.level - 1) * 0.18; // Lv1 = +25% atk, Lv5 = +97% atk
        refVillagers.current.forEach(target => {
          if (target.id !== smith.id && target.type !== 'blacksmith') {
            const dist = Math.hypot(target.x - smith.x, target.y - smith.y);
            if (dist <= smith.range) {
              target.buffAtkBonus = Math.max(target.buffAtkBonus, buffPct);
            }
          }
        });
      }
    });

    // 5. Update Villagers (attacks, healing, farming)
    const currentTime = Date.now();
    refVillagers.current.forEach(v => {
      // Stun check
      if (v.stunTimer > 0) {
        v.stunTimer -= dt;
        if (v.stunTimer <= 0) {
          v.stunTimer = 0;
          v.state = 'idle';
        }
        return; // Stunned villagers do nothing
      }

      // Handle Golem Summon countdown
      if (v.isSummoned) {
        v.summonTimer -= dt;
        if (v.summonTimer <= 0) {
          // Golem expires! Create puff dust
          createExplosionParticles(v.x, v.y, '#cfd8dc', 12);
          refVillagers.current = refVillagers.current.filter(item => item.id !== v.id);
          // Unblock blocked enemies
          v.blockedEnemyIds.forEach(eid => {
            const enemy = refEnemies.current.find(e => e.id === eid);
            if (enemy) enemy.blockUnitId = null;
          });
          return;
        }
      }

      // Action animations tick
      if (v.stateTimer > 0) {
        v.stateTimer -= dt * 0.1;
        if (v.stateTimer <= 0) {
          v.stateTimer = 0;
          v.state = 'idle';
        }
      }

      // Core behaviors
      if (v.type === 'farmer') {
        // Farmer generates emeralds
        v.lastAtkTime += dt;
        const speedFactor = refSkillActiveDurations.current.rally > 0 ? 1.5 : 1.0;
        const finalCooldown = v.cooldown / speedFactor;
        
        if (v.lastAtkTime >= finalCooldown) {
          v.lastAtkTime = 0;
          v.state = 'farming';
          v.stateTimer = 40;

          // Compute earnings
          const baseEarn = 10 + (v.level - 1) * 8; // Lv1 = 10, Lv5 = 42
          const rushMult = refSkillActiveDurations.current.rush > 0 ? 2 : 1;
          const finalEarn = baseEarn * rushMult;

          refStats.current.emeralds += finalEarn;
          refStats.current.score += finalEarn * 5;
          
          if (refSettings.current.sfxOn) audio.playEmerald();

          // Green floater text + sparkle stars
          createFloatingText(`+${finalEarn}`, v.x, v.y - 12, '#4caf50', 13);
          createSparkleParticles(v.x, v.y, '#4caf50', 6);
        }
      } else if (v.type === 'cleric') {
        // Cleric heals lowest health percentage ally in range
        v.lastAtkTime += dt;
        const speedFactor = refSkillActiveDurations.current.rally > 0 ? 1.5 : 1.0;
        const finalCooldown = v.cooldown / speedFactor;

        if (v.lastAtkTime >= finalCooldown) {
          // Find candidates
          let target: Villager | null = null;
          let minPct = 1.0;

          refVillagers.current.forEach(ally => {
            const dist = Math.hypot(ally.x - v.x, ally.y - v.y);
            if (dist <= v.range && ally.hp < ally.maxHp) {
              const pct = ally.hp / ally.maxHp;
              if (pct < minPct) {
                minPct = pct;
                target = ally;
              }
            }
          });

          if (target) {
            v.lastAtkTime = 0;
            v.state = 'healing';
            v.stateTimer = 35;

            // Heal calculation
            const healAmt = Math.round(v.atk * (1 + (v.level - 1) * 0.45)); // Lv1 = 20, Lv5 = 56
            (target as Villager).hp = Math.min((target as Villager).maxHp, (target as Villager).hp + healAmt);

            if (refSettings.current.sfxOn) audio.playHeal();

            // Create healing particles on target
            createHealParticles((target as Villager).x, (target as Villager).y);
            createFloatingText(`+${healAmt}`, (target as Villager).x, (target as Villager).y - 12, '#4caf50', 11);

            // Beam line visual projectile
            refProjectiles.current.push({
              id: nextId('proj'),
              type: 'heal_beam',
              x: v.x,
              y: v.y,
              targetX: (target as Villager).x,
              targetY: (target as Villager).y,
              speed: 999, // instant
              damage: 0,
              color: '#4caf50',
              splash: false
            });
          }
        }
      } else if (v.type === 'archer') {
        // Archer shoots arrow at enemy closest to goal
        v.lastAtkTime += dt;
        const speedFactor = refSkillActiveDurations.current.rally > 0 ? 1.5 : 1.0;
        const finalCooldown = v.cooldown / speedFactor;

        if (v.lastAtkTime >= finalCooldown) {
          // Find closest enemy in range
          const target = getPriorityTarget(v.x, v.y, v.range);
          if (target) {
            v.lastAtkTime = 0;
            v.state = 'attacking';
            v.stateTimer = 25;

            if (refSettings.current.sfxOn) audio.playArrow();

            // Shoot arrow projectile
            refProjectiles.current.push({
              id: nextId('proj'),
              type: 'arrow',
              x: v.x,
              y: v.y - 4,
              targetX: target.x,
              targetY: target.y,
              speed: 260 * (1 + (v.level - 1) * 0.1), // faster arrows on higher levels
              damage: Math.round(v.atk * (1 + (v.level - 1) * 0.45)), // Lv1 = 18, Lv5 = 50
              targetEnemyId: target.id,
              color: '#cfd8dc',
              splash: false
            });
          }
        }
      } else if (v.type === 'swordsman' || v.type === 'golem') {
        // Melee units (attacks blocked enemies first, otherwise adjacent enemies)
        v.lastAtkTime += dt;
        const speedFactor = refSkillActiveDurations.current.rally > 0 ? 1.5 : 1.0;
        const finalCooldown = v.cooldown / speedFactor;

        if (v.lastAtkTime >= finalCooldown) {
          let targets: Enemy[] = [];
          
          // Melee prioritizes blocked enemies
          if (v.blockedEnemyIds.length > 0) {
            v.blockedEnemyIds.forEach(eid => {
              const match = refEnemies.current.find(e => e.id === eid);
              if (match) targets.push(match);
            });
          } else {
            // Find any adjacent enemy
            const match = getPriorityTarget(v.x, v.y, v.range);
            if (match) targets.push(match);
          }

          if (targets.length > 0) {
            v.lastAtkTime = 0;
            v.state = 'attacking';
            v.stateTimer = 30;

            const finalDamage = Math.round(v.atk * (1 + (v.level - 1) * 0.45) * (1 + v.buffAtkBonus));

            if (v.type === 'swordsman') {
              // Single target attack
              const target = targets[0];
              dealDamageToEnemy(target, finalDamage);
              if (refSettings.current.sfxOn) audio.playSlash();

              // Slash arc particle
              createSlashFX(target.x, target.y);
            } else {
              // Golem splash attack (AoE punch hits all blocked enemies!)
              if (refSettings.current.sfxOn) audio.playExplosion();
              
              // Small screen shake on Golem punch
              createScreenShakeEffect();

              targets.forEach(t => {
                dealDamageToEnemy(t, finalDamage);
                createExplosionParticles(t.x, t.y, '#cfd8dc', 4);
              });
            }
          }
        }
      }
    });

    // 6. Update Enemies (walking, attacking blocks, stuns)
    refEnemies.current.forEach(e => {
      // Stun check
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        if (e.stunTimer <= 0) e.stunTimer = 0;
        return; // Stunned enemies cannot walk or attack
      }

      // Evoker stun scheduler
      if (e.type === 'evoker') {
        if (e.stunCooldownTimer > 0) {
          e.stunCooldownTimer -= dt;
        } else {
          // Look for random villager to stun
          const range = 150;
          const candidates = refVillagers.current.filter(v => {
            const dist = Math.hypot(v.x - e.x, v.y - e.y);
            return dist <= range && v.state !== 'stunned';
          });

          if (candidates.length > 0) {
            const target = candidates[Math.floor(Math.random() * candidates.length)];
            
            // Trigger stun on villager
            target.state = 'stunned';
            target.stunTimer = 4000; // 4 seconds
            e.stunCooldownTimer = 8000; // 8 seconds cooldown

            if (refSettings.current.sfxOn) audio.playEvokerSpell();

            // Summon Spell Fangs visual effect
            createStunSpellFX(target.x, target.y);
            createFloatingText('スタン！', target.x, target.y - 12, '#aa00ff', 12);
          }
        }
      }

      // Check block state
      if (e.blockUnitId) {
        // Melee fighting against blocker
        const blocker = refVillagers.current.find(v => v.id === e.blockUnitId);
        if (!blocker) {
          // Blocker died, resume walk
          e.blockUnitId = null;
        } else {
          // Tick melee attack
          e.lastAtkTime += dt;
          if (e.lastAtkTime >= e.atkCooldown) {
            e.lastAtkTime = 0;

            // Attack Blocker
            blocker.hp = Math.max(0, blocker.hp - e.atk);
            if (refSettings.current.sfxOn) audio.playHit();

            // Spark visual damage particle
            createExplosionParticles(blocker.x, blocker.y, '#ff1744', 5);
            createFloatingText(`-${e.atk}`, blocker.x, blocker.y - 8, '#ff1744', 11);

            // Check if blocker died
            if (blocker.hp <= 0) {
              // Blocker defeated! Create dust explosion
              createExplosionParticles(blocker.x, blocker.y, '#757575', 15);
              
              // Remove blocker
              refVillagers.current = refVillagers.current.filter(item => item.id !== blocker.id);
              
              // Free up all blocked enemies
              blocker.blockedEnemyIds.forEach(eid => {
                const affectedEnemy = refEnemies.current.find(item => item.id === eid);
                if (affectedEnemy) affectedEnemy.blockUnitId = null;
              });
              
              // Deselect if active
              if (selectedVillager && selectedVillager.id === blocker.id) {
                setSelectedVillager(null);
              }

              // Play minor failure pop
              if (refSettings.current.sfxOn) audio.playSlash();
            }
          }
        }
      } else {
        // Walking path waypoints towards goal
        const waypoints = currentStage.waypoints;
        if (e.pathIndex < waypoints.length) {
          const targetWp = waypoints[e.pathIndex];
          const dist = Math.hypot(targetWp[0] - e.x, targetWp[1] - e.y);

          const stepSpeed = e.speed * dtSeconds;

          if (dist <= stepSpeed) {
            // Arrived at waypoint
            e.x = targetWp[0];
            e.y = targetWp[1];
            e.pathIndex++;
            
            // Reached goal!
            if (e.pathIndex >= waypoints.length) {
              // Deduct lives
              refStats.current.lives = Math.max(0, refStats.current.lives - (e.type === 'ravager' ? 5 : 1));
              
              // Flash red screen overlay particles
              createRedOverlayFlash(e.x, e.y);
              
              if (refSettings.current.sfxOn) audio.playHit();

              // Remove enemy from play
              refEnemies.current = refEnemies.current.filter(item => item.id !== e.id);

              // Check Game Over
              if (refStats.current.lives <= 0) {
                refStats.current.lives = 0;
                triggerGameOver();
              }
              return;
            }
          } else {
            // Move along vector
            const angle = Math.atan2(targetWp[1] - e.y, targetWp[0] - e.x);
            e.x += Math.cos(angle) * stepSpeed;
            e.y += Math.sin(angle) * stepSpeed;

            // Animate bob walking cycle
            e.spriteBob = Math.sin(Date.now() * 0.015 * e.speed) * 2.5;
          }

          // Check block collision with blockers adjacent/overlapping on the path
          // Walkers only check collision with path tiles
          const currentGridX = Math.floor(e.x / CELL_SIZE);
          const currentGridY = Math.floor(e.y / CELL_SIZE);

          const candidateBlocker = refVillagers.current.find(v => {
            const isBlockerType = v.type === 'swordsman' || v.type === 'golem';
            const spaceOverlap = v.gridX === currentGridX && v.gridY === currentGridY;
            const blockLimit = v.type === 'swordsman' ? 1 : 3;
            const hasCapacity = v.blockedEnemyIds.length < blockLimit;
            return isBlockerType && spaceOverlap && hasCapacity;
          });

          if (candidateBlocker) {
            e.blockUnitId = candidateBlocker.id;
            e.lastAtkTime = 0; // reset combat timer
            candidateBlocker.blockedEnemyIds.push(e.id);
          }
        }
      }
    });

    // 7. Update Projectiles
    refProjectiles.current.forEach(p => {
      // Instant projectile (like healing beam) vanishes after 1 frame
      if (p.speed >= 900) {
        refProjectiles.current = refProjectiles.current.filter(item => item.id !== p.id);
        return;
      }

      // Fly towards target coordinate
      const dist = Math.hypot(p.targetX - p.x, p.targetY - p.y);
      const step = p.speed * dtSeconds;

      if (dist <= step) {
        // Reached target
        if (p.type === 'arrow' && p.targetEnemyId) {
          const enemy = refEnemies.current.find(e => e.id === p.targetEnemyId);
          if (enemy) {
            dealDamageToEnemy(enemy, p.damage);
            if (refSettings.current.sfxOn) audio.playHit();
            createExplosionParticles(enemy.x, enemy.y, '#cfd8dc', 4);
          }
        }
        
        // Remove projectile
        refProjectiles.current = refProjectiles.current.filter(item => item.id !== p.id);
      } else {
        const angle = Math.atan2(p.targetY - p.y, p.targetX - p.x);
        p.x += Math.cos(angle) * step;
        p.y += Math.sin(angle) * step;
      }
    });

    // 8. Auto Next Wave check (if queue is empty and all monsters on board are dead)
    if (refWaveInProgress.current && refSpawnQueue.current.length === 0 && refEnemies.current.length === 0) {
      refWaveInProgress.current = false;
      
      // Calculate Wave Reward Emeralds
      const reward = 40 + refStats.current.wave * 10; // Escalating wave cleared prize
      refStats.current.emeralds += reward;
      refStats.current.score += reward * 15;

      // Play success arpeggio
      if (refSettings.current.sfxOn) audio.playUpgrade();

      // Giant center message particles
      createFloatingText(`ウェーブ ${refStats.current.wave} クリア! +${reward}💎`, 400, 200, '#ffd54f', 18);
      
      // Save progress automatically!
      saveGameState();

      // Check Game Clear Condition
      if (refStats.current.wave >= 30) {
        triggerGameClear();
      } else {
        // Prepare next wave auto-countdown
        refWaveCooldown.current = 10; 
      }
    }
  };

  // Dedicated lightweight particle physical updater
  const updateParticlesOnly = (dt: number) => {
    refParticles.current.forEach(p => {
      p.x += p.vx * (dt / 16.6);
      p.y += p.vy * (dt / 16.6);
      p.alpha -= 0.015 * (dt / 16.6);
      p.life -= dt;
    });

    refParticles.current = refParticles.current.filter(p => p.life > 0 && p.alpha > 0);
  };

  // --- HELPER METRIC SCANNERS ---
  const getPriorityTarget = (vx: number, vy: number, range: number): Enemy | null => {
    let closestTarget: Enemy | null = null;
    let maxProgress = -1;

    refEnemies.current.forEach(e => {
      const dist = Math.hypot(e.x - vx, e.y - vy);
      if (dist <= range) {
        // Target closest to goal is prioritized (higher path index + lower distance to next waypoint)
        const progress = e.pathIndex * 1000 - dist;
        if (progress > maxProgress) {
          maxProgress = progress;
          closestTarget = e;
        }
      }
    });

    return closestTarget;
  };

  // Deal damage to monster and check death
  const dealDamageToEnemy = (enemy: Enemy, damage: number) => {
    enemy.hp = Math.max(0, enemy.hp - damage);
    
    // Create red physical splash damage numbers
    createFloatingText(`-${damage}`, enemy.x, enemy.y - 12, '#ff1744', 11);

    if (enemy.hp <= 0) {
      // Defeated! Credit rewards
      const rushMult = refSkillActiveDurations.current.rush > 0 ? 2 : 1;
      const rewardAmt = Math.round(enemy.reward * rushMult);

      refStats.current.emeralds += rewardAmt;
      refStats.current.kills += 1;
      refStats.current.score += enemy.reward * 10;

      // Floating reward coin marker
      createFloatingText(`+${rewardAmt}`, enemy.x, enemy.y - 20, '#ffeb3b', 12);
      createSparkleParticles(enemy.x, enemy.y, '#ffeb3b', 8);

      // Unblock unit blocking this enemy
      if (enemy.blockUnitId) {
        const blocker = refVillagers.current.find(v => v.id === enemy.blockUnitId);
        if (blocker) {
          blocker.blockedEnemyIds = blocker.blockedEnemyIds.filter(id => id !== enemy.id);
        }
      }

      // Remove from simulation
      refEnemies.current = refEnemies.current.filter(item => item.id !== enemy.id);
    }
  };

  // Handle skill durations and cooling down timers
  const updateSkillTimers = (dtSec: number) => {
    // Cooldown reductions
    if (refSkillCooldowns.current.rally > 0) {
      refSkillCooldowns.current.rally = Math.max(0, refSkillCooldowns.current.rally - dtSec);
    }
    if (refSkillCooldowns.current.golem > 0) {
      refSkillCooldowns.current.golem = Math.max(0, refSkillCooldowns.current.golem - dtSec);
    }
    if (refSkillCooldowns.current.heal > 0) {
      refSkillCooldowns.current.heal = Math.max(0, refSkillCooldowns.current.heal - dtSec);
    }
    if (refSkillCooldowns.current.rush > 0) {
      refSkillCooldowns.current.rush = Math.max(0, refSkillCooldowns.current.rush - dtSec);
    }

    // Active duration reductions
    if (refSkillActiveDurations.current.rally > 0) {
      refSkillActiveDurations.current.rally = Math.max(0, refSkillActiveDurations.current.rally - dtSec);
    }
    if (refSkillActiveDurations.current.rush > 0) {
      refSkillActiveDurations.current.rush = Math.max(0, refSkillActiveDurations.current.rush - dtSec);
    }
  };

  // --- STAGE ADVANCING WAVE GENERATOR ---
  const startNextWave = () => {
    if (refWaveInProgress.current) return;

    refStats.current.wave += 1;
    
    // Change stage index dynamically every 5 waves (up to 30)
    const nextStageIdx = Math.min(5, Math.floor((refStats.current.wave - 1) / 5));
    if (nextStageIdx !== refStats.current.stageIndex) {
      refStats.current.stageIndex = nextStageIdx;
      // Change background music style based on map
      audio.stopBGM();
      audio.startBGM(nextStageIdx);
    }

    const currentWave = refStats.current.wave;

    // Generate enemy queue procedurally or precisely for extreme fun pacing
    const queue: EnemyType[] = [];
    
    // Calculate total enemies based on wave number
    let pillagersCount = 5 + currentWave * 2;
    let vindicatorsCount = 0;
    let evokersCount = 0;
    let ravagersCount = 0;

    // Boss indicators (every 10 waves)
    if (currentWave % 10 === 0) {
      ravagersCount = Math.floor(currentWave / 10);
    }

    if (currentWave > 5) {
      vindicatorsCount = Math.floor(currentWave * 1.2);
    }
    if (currentWave > 10) {
      evokersCount = Math.floor(currentWave * 0.6);
    }

    // Populate spawn queue and shuffle slightly
    for (let i = 0; i < pillagersCount; i++) queue.push('pillager');
    for (let i = 0; i < vindicatorsCount; i++) queue.push('vindicator');
    for (let i = 0; i < evokersCount; i++) queue.push('evoker');
    for (let i = 0; i < ravagersCount; i++) queue.push('ravager');

    // Shuffle queue to mix up spawns
    queue.sort(() => Math.random() - 0.5);

    refSpawnQueue.current = queue;
    refSpawnTimer.current = 0;
    refWaveInProgress.current = true;
    refWaveCooldown.current = 0;

    // Center warning banner particles
    createFloatingText(`ウェーブ ${currentWave} 襲撃接近中！`, 400, 150, '#ff1744', 20);
    
    if (refSettings.current.sfxOn) audio.playSkill();
    
    syncStateToReactUI();
  };

  const spawnNextEnemy = () => {
    if (refSpawnQueue.current.length === 0) return;

    const type = refSpawnQueue.current.shift()!;
    const startWp = currentStage.waypoints[0];

    // Difficulty scaling factor
    let diffMult = 1.0;
    if (refStats.current.difficulty === 'easy') diffMult = 0.7;
    if (refStats.current.difficulty === 'hard') diffMult = 1.3;
    if (refStats.current.difficulty === 'hardcore') diffMult = 1.6;

    // Base enemy configs
    let maxHp = 100;
    let speed = 40;
    let atk = 10;
    let reward = 10;
    let jpName = 'ピリジャー';

    if (type === 'pillager') {
      maxHp = 100; speed = 40; atk = 10; reward = 12; jpName = 'ピリジャー';
    } else if (type === 'vindicator') {
      maxHp = 220; speed = 62; atk = 25; reward = 22; jpName = 'ヴィンディケーター';
    } else if (type === 'evoker') {
      maxHp = 300; speed = 36; atk = 20; reward = 35; jpName = 'エヴォーカー';
    } else if (type === 'ravager') {
      maxHp = 1200; speed = 24; atk = 80; reward = 150; jpName = 'ラヴェジャー';
    }

    const enemy: Enemy = {
      id: nextId('enemy'),
      type,
      x: startWp[0],
      y: startWp[1],
      hp: Math.round(maxHp * diffMult),
      maxHp: Math.round(maxHp * diffMult),
      speed,
      originalSpeed: speed,
      atk,
      atkCooldown: type === 'ravager' ? 2400 : 1500, // slower heavy hits
      lastAtkTime: 0,
      range: 15,
      pathIndex: 1,
      blockUnitId: null,
      stunTimer: 0,
      stunCooldownTimer: 4000, // Evoker starts with 4s cooldown
      isBoss: type === 'ravager',
      reward,
      name: type,
      jpName,
      spriteBob: 0
    };

    refEnemies.current.push(enemy);
  };

  // --- PARTICLE EMITTERS (GRAPHICS REFS) ---
  const createFloatingText = (text: string, x: number, y: number, color: string, size = 12) => {
    refParticles.current.push({
      id: nextId('part'),
      type: 'text',
      x,
      y,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -1.2,
      alpha: 1.0,
      color,
      size: 0,
      life: 1100,
      maxLife: 1100,
      text,
      fontSize: size
    });
  };

  const createSparkleParticles = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      refParticles.current.push({
        id: nextId('part'),
        type: 'sparkle',
        x,
        y,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3 - 1,
        alpha: 1.0,
        color,
        size: Math.random() * 4 + 3,
        life: 800,
        maxLife: 800
      });
    }
  };

  const createHealParticles = (x: number, y: number) => {
    for (let i = 0; i < 6; i++) {
      refParticles.current.push({
        id: nextId('part'),
        type: 'heal',
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: 0,
        vy: -0.8,
        alpha: 1.0,
        color: '#4caf50',
        size: 10,
        life: 1000,
        maxLife: 1000
      });
    }
  };

  const createExplosionParticles = (x: number, y: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      refParticles.current.push({
        id: nextId('part'),
        type: 'bubble',
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        alpha: 1.0,
        color,
        size: Math.random() * 3 + 2,
        life: 600,
        maxLife: 600
      });
    }
  };

  const createStunSpellFX = (x: number, y: number) => {
    refParticles.current.push({
      id: nextId('part'),
      type: 'fang_strike',
      x,
      y,
      vx: 0,
      vy: 0,
      alpha: 1.0,
      color: '#ea80fc',
      size: 20,
      life: 750,
      maxLife: 750
    });
  };

  const createSlashFX = (x: number, y: number) => {
    refParticles.current.push({
      id: nextId('part'),
      type: 'stun', // lightweight circle rings
      x,
      y,
      vx: 0,
      vy: 0,
      alpha: 1.0,
      color: 'rgba(255,255,255,0.7)',
      size: 15,
      life: 250,
      maxLife: 250
    });
  };

  // Pulse screen borders with red glow
  const createRedOverlayFlash = (x: number, y: number) => {
    for (let i = 0; i < 15; i++) {
      refParticles.current.push({
        id: nextId('part'),
        type: 'bubble',
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        alpha: 0.8,
        color: '#ff1744',
        size: Math.random() * 8 + 6,
        life: 1000,
        maxLife: 1000
      });
    }
  };

  // Screen shake illusion trigger
  const createScreenShakeEffect = () => {
    // We can add a quick screen shake simply by shifting all particles by random coords
    refParticles.current.forEach(p => {
      p.x += (Math.random() - 0.5) * 5;
      p.y += (Math.random() - 0.5) * 5;
    });
  };

  // --- GAME ENDINGS SYSTEM ---
  const triggerGameOver = () => {
    refStats.current.isGameOver = true;
    stopGameLoop();
    audio.stopBGM();
    if (refSettings.current.sfxOn) audio.playGameOver();
    
    // Save High Score
    saveHighScoreRecord();
    syncStateToReactUI();
  };

  const triggerGameClear = () => {
    refStats.current.isGameClear = true;
    stopGameLoop();
    audio.stopBGM();
    if (refSettings.current.sfxOn) audio.playGameClear();
    
    saveHighScoreRecord();
    syncStateToReactUI();
  };

  const saveHighScoreRecord = () => {
    const record: HighScore = {
      difficulty: refStats.current.difficulty,
      wave: refStats.current.wave,
      kills: refStats.current.kills,
      score: refStats.current.score,
      date: new Date().toLocaleDateString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };

    const currentScores = [...highScores, record];
    // Sort descending by score
    currentScores.sort((a, b) => b.score - a.score);
    const topScores = currentScores.slice(0, 10); // Keep top 10

    setHighScores(topScores);
    localStorage.setItem('village_defense_high_scores', JSON.stringify(topScores));
    localStorage.removeItem('village_defense_save'); // Clear current saved state
    setHasSavedGame(false);
  };

  // --- TILE CLICK & PLACEMENT LOGIC ---
  const handleTileClick = (gridX: number, gridY: number) => {
    if (refStats.current.isPaused) return;

    // Check click on existing villager first for selecting
    const match = refVillagers.current.find(v => v.gridX === gridX && v.gridY === gridY);

    if (placingType) {
      // PLACING NEW UNIT
      const statsForType = BASE_VILLAGER_STATS[placingType];
      const isMelee = placingType === 'swordsman' || placingType === 'golem';
      
      const isPathCell = currentStage.pathCells.some(c => c.x === gridX && c.y === gridY);
      const isObstacle = currentStage.obstacles.some(c => c.x === gridX && c.y === gridY);
      const isOccupied = refVillagers.current.some(v => v.gridX === gridX && v.gridY === gridY);

      let isValid = false;
      if (isMelee) {
        isValid = isPathCell && !isObstacle && !isOccupied;
      } else {
        isValid = !isPathCell && !isObstacle && !isOccupied;
      }

      const cost = placingType === 'farmer' ? 50 : placingType === 'archer' ? 100 : placingType === 'swordsman' ? 150 : placingType === 'blacksmith' ? 200 : placingType === 'cleric' ? 180 : 500;

      if (isValid && refStats.current.emeralds >= cost) {
        refStats.current.emeralds -= cost;
        
        // Add villager
        const villager: Villager = {
          id: nextId('villager'),
          type: placingType,
          x: gridX * CELL_SIZE + CELL_SIZE / 2,
          y: gridY * CELL_SIZE + CELL_SIZE / 2,
          gridX,
          gridY,
          level: 1,
          hp: statsForType.maxHp,
          maxHp: statsForType.maxHp,
          atk: statsForType.atk,
          range: statsForType.range,
          cooldown: statsForType.cooldown,
          lastAtkTime: 0,
          state: 'idle',
          stateTimer: 0,
          blockedEnemyIds: [],
          stunTimer: 0,
          buffAtkBonus: 0,
          isSummoned: false,
          summonTimer: 0,
          angle: 0
        };

        refVillagers.current.push(villager);
        if (refSettings.current.sfxOn) audio.playUpgrade();
        createSparkleParticles(villager.x, villager.y, '#ffd54f', 10);
        
        // Save current changes
        saveGameState();

        setPlacingType(null); // Deselect shop placement
        setSelectedVillager(villager); // Select placed unit
      } else {
        if (refSettings.current.sfxOn) audio.playHit();
      }
    } else if (tempGolemActive) {
      // PLACING TEMPORARY TACTICAL GOLEM
      const isPathCell = currentStage.pathCells.some(c => c.x === gridX && c.y === gridY);
      const isObstacle = currentStage.obstacles.some(c => c.x === gridX && c.y === gridY);
      const isOccupied = refVillagers.current.some(v => v.gridX === gridX && v.gridY === gridY);

      if (isPathCell && !isObstacle && !isOccupied) {
        // Spawn summoned temporary golem
        const statsForType = BASE_VILLAGER_STATS['golem'];
        const golem: Villager = {
          id: nextId('villager'),
          type: 'golem',
          x: gridX * CELL_SIZE + CELL_SIZE / 2,
          y: gridY * CELL_SIZE + CELL_SIZE / 2,
          gridX,
          gridY,
          level: 1,
          hp: statsForType.maxHp * 0.8, // summoned is slightly lower HP than permanent
          maxHp: statsForType.maxHp * 0.8,
          atk: statsForType.atk,
          range: statsForType.range,
          cooldown: statsForType.cooldown,
          lastAtkTime: 0,
          state: 'idle',
          stateTimer: 0,
          blockedEnemyIds: [],
          stunTimer: 0,
          buffAtkBonus: 0,
          isSummoned: true,
          summonTimer: 20000, // 20 seconds
          angle: 0
        };

        refVillagers.current.push(golem);
        if (refSettings.current.sfxOn) audio.playSkill();
        createSparkleParticles(golem.x, golem.y, '#9c27b0', 12);
        
        setTempGolemActive(false);
      } else {
        if (refSettings.current.sfxOn) audio.playHit();
      }
    } else {
      // SELECT UNIT
      if (match) {
        if (refSettings.current.sfxOn) audio.playHit();
        setSelectedVillager(match);
      } else {
        setSelectedVillager(null);
      }
    }

    syncStateToReactUI();
  };

  const handleTileHover = (gridX: number, gridY: number) => {
    setMouseGrid({ x: gridX, y: gridY });
  };

  // --- UNIT UPGRADE & SELL CONTROL ---
  const handleUpgradeSelected = () => {
    if (!selectedVillager) return;

    const v = refVillagers.current.find(item => item.id === selectedVillager.id);
    if (!v || v.level >= 5) return;

    const cost = v.level * 100;
    if (refStats.current.emeralds >= cost) {
      refStats.current.emeralds -= cost;
      
      // Perform upgrade calculations
      v.level += 1;
      v.maxHp = Math.round(v.maxHp * 1.4);
      v.hp = v.maxHp; // Heal to full on level up!
      v.atk = Math.round(v.atk * 1.35);
      v.range = Math.round(v.range * 1.1);
      v.cooldown = Math.round(v.cooldown * 0.92);

      if (refSettings.current.sfxOn) audio.playUpgrade();
      createSparkleParticles(v.x, v.y, '#ffd54f', 12);
      createFloatingText('レベルアップ！', v.x, v.y - 15, '#ffea00', 13);

      setSelectedVillager({ ...v });
      saveGameState();
      syncStateToReactUI();
    }
  };

  const handleSellSelected = () => {
    if (!selectedVillager) return;

    const v = refVillagers.current.find(item => item.id === selectedVillager.id);
    if (!v) return;

    let baseCost = 50;
    if (v.type === 'archer') baseCost = 100;
    if (v.type === 'swordsman') baseCost = 150;
    if (v.type === 'blacksmith') baseCost = 200;
    if (v.type === 'cleric') baseCost = 180;
    if (v.type === 'golem') baseCost = 500;

    let invested = baseCost;
    for (let i = 1; i < v.level; i++) {
      invested += i * 100;
    }
    const refund = Math.floor(invested * 0.7);

    // Refund emeralds
    refStats.current.emeralds += refund;

    // Remove from active list
    refVillagers.current = refVillagers.current.filter(item => item.id !== v.id);

    // Free any blocked enemies
    v.blockedEnemyIds.forEach(eid => {
      const enemy = refEnemies.current.find(e => e.id === eid);
      if (enemy) enemy.blockUnitId = null;
    });

    if (refSettings.current.sfxOn) audio.playUpgrade();
    createExplosionParticles(v.x, v.y, '#cfd8dc', 10);
    createFloatingText(`+${refund}`, v.x, v.y - 12, '#ffeb3b', 12);

    setSelectedVillager(null);
    saveGameState();
    syncStateToReactUI();
  };

  // --- TACTICAL ACTIVE SKILLS TRIGGERS ---
  const handleTriggerRallySkill = () => {
    if (refSkillCooldowns.current.rally > 0) return;

    refSkillCooldowns.current.rally = 45; // 45s cooldown
    refSkillActiveDurations.current.rally = 15; // 15s active duration

    if (refSettings.current.sfxOn) audio.playSkill();
    createFloatingText('村人集合：攻速アップ！📢', 400, 200, '#ff9100', 16);
    createSparkleParticles(400, 250, '#ff9100', 25);

    syncStateToReactUI();
  };

  const handleTriggerGolemSkill = () => {
    if (refSkillCooldowns.current.golem > 0) return;

    // Activate summon placing state
    setTempGolemActive(true);
    refSkillCooldowns.current.golem = 60; // 60s cooldown

    if (refSettings.current.sfxOn) audio.playHit();
    createFloatingText('通路上にゴーレムを配置してください🤖', 400, 200, '#9c27b0', 14);

    syncStateToReactUI();
  };

  const handleTriggerHealSkill = () => {
    if (refSkillCooldowns.current.heal > 0) return;

    refSkillCooldowns.current.heal = 40; // 40s cooldown

    // Instantly heal all villagers by 50% max HP
    refVillagers.current.forEach(v => {
      const healAmt = Math.round(v.maxHp * 0.5);
      v.hp = Math.min(v.maxHp, v.hp + healAmt);
      createHealParticles(v.x, v.y);
      createFloatingText(`+${healAmt}`, v.x, v.y - 12, '#4caf50', 11);
    });

    if (refSettings.current.sfxOn) audio.playHeal();
    createFloatingText('癒やしの祈り：全味方回復！💖', 400, 200, '#e91e63', 16);
    createSparkleParticles(400, 250, '#e91e63', 25);

    syncStateToReactUI();
  };

  const handleTriggerRushSkill = () => {
    if (refSkillCooldowns.current.rush > 0) return;

    refSkillCooldowns.current.rush = 90; // 90s cooldown
    refSkillActiveDurations.current.rush = 30; // 30s duration

    if (refSettings.current.sfxOn) audio.playSkill();
    createFloatingText('エメラルドラッシュ！💰', 400, 200, '#00e676', 18);
    createSparkleParticles(400, 250, '#00e676', 25);

    syncStateToReactUI();
  };

  // --- STAGE FLOW ACTIONS ---
  const handleTogglePause = () => {
    refStats.current.isPaused = !refStats.current.isPaused;
    
    if (refStats.current.isPaused) {
      audio.stopBGM();
    } else {
      audio.startBGM(refStats.current.stageIndex);
    }
    syncStateToReactUI();
  };

  const handleToggleSpeed = () => {
    const currentMult = refStats.current.speedMultiplier;
    refStats.current.speedMultiplier = currentMult === 1 ? 2 : 1;
    syncStateToReactUI();
  };

  // --- MENU NAVIGATION FLOWS ---
  const handleStartNewGame = (diff: Difficulty) => {
    // 1. Establish initial stats based on difficulty
    let startingLives = 20;
    let startingEmeralds = 200;

    if (diff === 'easy') {
      startingLives = 30; startingEmeralds = 400;
    } else if (diff === 'normal') {
      startingLives = 20; startingEmeralds = 200;
    } else if (diff === 'hard') {
      startingLives = 10; startingEmeralds = 150;
    } else if (diff === 'hardcore') {
      startingLives = 1; startingEmeralds = 100;
    }

    const initialStats: GameStats = {
      lives: startingLives,
      maxLives: startingLives,
      emeralds: startingEmeralds,
      score: 0,
      kills: 0,
      wave: 0, // starts at 0, goes to 1 on next wave trigger
      difficulty: diff,
      stageIndex: 0,
      isGameOver: false,
      isGameClear: false,
      isPaused: false,
      activeSkills: {
        rallyTimer: 0,
        golemTimer: 0,
        rushTimer: 0
      }
    };

    // 2. Wipe active lists
    refVillagers.current = [];
    refEnemies.current = [];
    refProjectiles.current = [];
    refParticles.current = [];
    
    refSpawnQueue.current = [];
    refSpawnTimer.current = 0;
    refWaveInProgress.current = false;
    refWaveCooldown.current = 5; // Starting wait countdown

    refSkillCooldowns.current = { rally: 0, golem: 0, heal: 0, rush: 0 };
    refSkillActiveDurations.current = { rally: 0, rush: 0 };

    refStats.current = initialStats;
    setStats(initialStats);
    setWaveInProgress(false);
    setWaveCooldown(5);
    setTempGolemActive(false);

    setSelectedVillager(null);
    setPlacingType(null);

    // 3. Save Game layout
    localStorage.removeItem('village_defense_save');
    setHasSavedGame(false);

    // 4. Change routes
    audio.stopBGM();
    audio.startBGM(0); // Forest BGM start
    setView('game');
    startGameLoop();
  };

  const handleContinueGame = () => {
    const saved = localStorage.getItem('village_defense_save');
    if (!saved) return;

    try {
      const stateToRestore: SavedGame = JSON.parse(saved);

      // Restore simulation variables
      refStats.current = stateToRestore.stats;
      refVillagers.current = stateToRestore.villagers;
      refEnemies.current = stateToRestore.enemies;
      refProjectiles.current = stateToRestore.projectiles;
      refParticles.current = [];

      refWaveInProgress.current = stateToRestore.waveInProgress;
      refWaveCooldown.current = stateToRestore.waveCooldown || 10;

      // Set React UI tracking values
      setStats({ ...refStats.current });
      setWaveInProgress(refWaveInProgress.current);
      setWaveCooldown(refWaveCooldown.current);

      setSelectedVillager(null);
      setPlacingType(null);

      // Restore BGM correctly
      audio.stopBGM();
      audio.startBGM(refStats.current.stageIndex);

      setView('game');
      startGameLoop();
    } catch (e) {
      console.error('Failed to parse saved state', e);
      alert('セーブデータの復元に失敗しました。');
    }
  };

  const handleExitToMenu = () => {
    saveGameState();
    stopGameLoop();
    audio.stopBGM();
    audio.startBGM(0); // Main menu arpeggio loop
    setView('menu');
  };

  const handleRestartGame = () => {
    handleStartNewGame(refStats.current.difficulty);
  };

  // Cleanup loop on unmount
  useEffect(() => {
    return () => {
      stopGameLoop();
    };
  }, []);

  return (
    <div 
      id="game_app_viewport" 
      className={`w-full bg-slate-950 flex flex-col items-center justify-center font-sans ${
        view === 'game' ? 'min-h-screen py-4 overflow-y-auto' : 'h-screen'
      }`}
    >
      {view === 'menu' ? (
        <MainMenu
          onStartNewGame={handleStartNewGame}
          onContinueGame={handleContinueGame}
          hasSavedGame={hasSavedGame}
          highScores={highScores}
          settings={settings}
          onUpdateSettings={updateSettings}
        />
      ) : (
        <div id="gameplay_stage_container" className="w-full max-w-5xl px-3 md:px-4 flex flex-col items-center justify-center">
          <GameUI
            stats={stats}
            villagers={refVillagers.current}
            selectedVillager={selectedVillager}
            placingType={placingType}
            speedMultiplier={stats.speedMultiplier}
            waveCooldown={waveCooldown}
            waveInProgress={waveInProgress}
            tempGolemActive={tempGolemActive}
            skillCooldowns={skillCooldowns}
            skillActiveDurations={skillActiveDurations}
            onSelectShopItem={setPlacingType}
            onUpgradeSelected={handleUpgradeSelected}
            onSellSelected={handleSellSelected}
            onTogglePause={handleTogglePause}
            onToggleSpeed={handleToggleSpeed}
            onStartNextWave={startNextWave}
            onTriggerRallySkill={handleTriggerRallySkill}
            onTriggerGolemSkill={handleTriggerGolemSkill}
            onTriggerHealSkill={handleTriggerHealSkill}
            onTriggerRushSkill={handleTriggerRushSkill}
            onRestartGame={handleRestartGame}
            onExitToMenu={handleExitToMenu}
            stageName={currentStage.jpName}
          >
            <GameCanvas
              mapData={currentStage}
              villagers={refVillagers.current}
              enemies={refEnemies.current}
              projectiles={refProjectiles.current}
              particles={refParticles.current}
              placingType={placingType}
              selectedVillager={selectedVillager}
              mouseGrid={mouseGrid}
              showRanges={settings.showRanges}
              onTileClick={handleTileClick}
              onTileHover={handleTileHover}
              tempGolemActive={tempGolemActive}
            />
          </GameUI>
        </div>
      )}
    </div>
  );
}
