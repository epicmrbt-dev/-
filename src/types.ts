export type StageTheme = 'grassland' | 'forest' | 'snow' | 'desert' | 'nether' | 'end';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'hardcore';
export type VillagerType = 'farmer' | 'archer' | 'swordsman' | 'blacksmith' | 'cleric' | 'golem';
export type EnemyType = 'pillager' | 'vindicator' | 'evoker' | 'ravager';

export interface VillagerStats {
  name: string;
  jpName: string;
  cost: number;
  maxHp: number;
  atk: number;
  range: number; // in pixels
  cooldown: number; // in frames or ms (we can use ms)
  description: string;
}

export interface Villager {
  id: string;
  type: VillagerType;
  x: number;
  y: number;
  gridX: number;
  gridY: number;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  cooldown: number; // attack interval in ms
  lastAtkTime: number;
  state: 'idle' | 'attacking' | 'healing' | 'farming' | 'stunned';
  stateTimer: number; // to control attack animation frames
  blockedEnemyIds: string[]; // enemies currently blocked by this unit
  stunTimer: number; // stun duration left in ms
  buffAtkBonus: number; // multiplier bonus (e.g., 0.25 = +25% attack power)
  isSummoned: boolean; // if created by temporary Golem skill
  summonTimer: number; // remaining summon duration in ms
  angle: number; // rotation angle for drawing
}

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  originalSpeed: number;
  atk: number;
  atkCooldown: number; // ms between attacks
  lastAtkTime: number;
  range: number; // melee range
  pathIndex: number; // current waypoint target index
  blockUnitId: string | null; // id of villager blocking this enemy
  stunTimer: number; // stun duration left on villager (for Evoker)
  stunCooldownTimer: number; // cooldown before Evoker can stun again
  isBoss: boolean;
  reward: number;
  name: string;
  jpName: string;
  spriteBob: number; // bounce height for walking
}

export interface Projectile {
  id: string;
  type: 'arrow' | 'fang' | 'heal_beam' | 'slash';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  targetEnemyId?: string;
  targetVillagerId?: string;
  color: string;
  splash: boolean;
}

export interface Particle {
  id: string;
  type: 'sparkle' | 'bubble' | 'text' | 'splash' | 'heal' | 'stun' | 'fang_strike';
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  text?: string;
  fontSize?: number;
}

export interface GameStats {
  lives: number;
  maxLives: number;
  emeralds: number;
  score: number;
  kills: number;
  wave: number;
  difficulty: Difficulty;
  stageIndex: number; // 0 to 5 matching the themes
  isGameOver: boolean;
  isGameClear: boolean;
  isPaused: boolean;
  activeSkills: {
    rallyTimer: number; // Villager Rally remaining duration
    golemTimer: number; // Summon Golem placement mode (is active if > 0)
    rushTimer: number;  // Emerald Rush remaining duration
  };
}

export interface HighScore {
  difficulty: Difficulty;
  wave: number;
  kills: number;
  score: number;
  date: string;
}

export interface GameSettings {
  bgmOn: boolean;
  sfxOn: boolean;
  showRanges: boolean;
}

export interface SavedGame {
  stats: GameStats;
  villagers: Villager[];
  enemies: Enemy[];
  projectiles: Projectile[];
  waveInProgress: boolean;
  waveCooldown: number;
  savedAt: string;
}
