import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, Play, Shield, HelpCircle, Settings, Award, ArrowRight, Map } from 'lucide-react';
import { audio } from '../utils/audio';
import { Difficulty, GameSettings, HighScore } from '../types';
import MapDisplayModal from './MapDisplayModal';
import { STAGES } from '../utils/maps';

interface MainMenuProps {
  onStartNewGame: (difficulty: Difficulty) => void;
  onContinueGame: () => void;
  hasSavedGame: boolean;
  highScores: HighScore[];
  settings: GameSettings;
  onUpdateSettings: (s: GameSettings) => void;
}

export default function MainMenu({
  onStartNewGame,
  onContinueGame,
  hasSavedGame,
  highScores,
  settings,
  onUpdateSettings
}: MainMenuProps) {
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHighScores, setShowHighScores] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Background animation of a night village
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Stars
    const stars: { x: number; y: number; r: number; alpha: number; d: number }[] = [];
    for (let i = 0; i < 80; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height * 0.6),
        r: Math.random() * 1.5 + 0.5,
        alpha: Math.random(),
        d: Math.random() * 0.02 + 0.005
      });
    }

    // Glowing particles (fireflies or sparks)
    const fireflies: { x: number; y: number; r: number; vy: number; vx: number; alpha: number }[] = [];
    for (let i = 0; i < 20; i++) {
      fireflies.push({
        x: Math.random() * width,
        y: height * 0.5 + Math.random() * (height * 0.5),
        r: Math.random() * 2 + 1,
        vy: -(Math.random() * 0.5 + 0.2),
        vx: (Math.random() - 0.5) * 0.4,
        alpha: Math.random()
      });
    }

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const draw = () => {
      ctx.fillStyle = '#0a0914'; // Dark space midnight blue
      ctx.fillRect(0, 0, width, height);

      // Square stars twinkling
      ctx.fillStyle = '#ffffff';
      stars.forEach(s => {
        s.alpha += s.d;
        if (s.alpha > 1 || s.alpha < 0) s.d = -s.d;
        ctx.globalAlpha = s.alpha;
        ctx.fillRect(s.x, s.y, s.r * 2.5, s.r * 2.5); // Square blocky star
      });
      ctx.globalAlpha = 1.0;

      // Draw distant hills (stepped Minecraft terrain!)
      ctx.fillStyle = '#100e26';
      ctx.beginPath();
      const stepSize = 16;
      for (let x = 0; x < width; x += stepSize) {
        let h = height * 0.62 + Math.sin(x * 0.003) * 60 + Math.cos(x * 0.008) * 20;
        h = Math.floor(h / stepSize) * stepSize;
        if (x === 0) {
          ctx.moveTo(0, height);
          ctx.lineTo(0, h);
        } else {
          ctx.lineTo(x, h);
          ctx.lineTo(x + stepSize, h);
        }
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Midground stepped hills
      ctx.fillStyle = '#181536';
      ctx.beginPath();
      for (let x = 0; x < width; x += stepSize) {
        let h = height * 0.76 + Math.cos(x * 0.004) * 45 + Math.sin(x * 0.012) * 15;
        h = Math.floor(h / stepSize) * stepSize;
        if (x === 0) {
          ctx.moveTo(0, height);
          ctx.lineTo(0, h);
        } else {
          ctx.lineTo(x, h);
          ctx.lineTo(x + stepSize, h);
        }
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Rooftops silhouttes - Blocky pixel houses!
      ctx.fillStyle = '#0e0b1f';
      // House 1
      const h1X = Math.floor((width * 0.15) / stepSize) * stepSize;
      const h1Y = Math.floor((height * 0.74) / stepSize) * stepSize;
      ctx.fillRect(h1X, h1Y, 64, height - h1Y);
      // Triangle blocky roof
      ctx.fillStyle = '#1b122e';
      ctx.fillRect(h1X - 8, h1Y - 16, 80, 16);
      ctx.fillRect(h1X, h1Y - 32, 64, 16);
      ctx.fillRect(h1X + 16, h1Y - 48, 32, 16);

      // House 2
      const h2X = Math.floor((width * 0.75) / stepSize) * stepSize;
      const h2Y = Math.floor((height * 0.77) / stepSize) * stepSize;
      ctx.fillStyle = '#0e0b1f';
      ctx.fillRect(h2X, h2Y, 80, height - h2Y);
      // Roof
      ctx.fillStyle = '#1b122e';
      ctx.fillRect(h2X - 8, h2Y - 16, 96, 16);
      ctx.fillRect(h2X, h2Y - 32, 80, 16);
      ctx.fillRect(h2X + 16, h2Y - 48, 48, 16);

      // Square fireflies rising
      fireflies.forEach(f => {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y < height * 0.4) {
          f.y = height + 10;
          f.x = Math.random() * width;
        }
        ctx.fillStyle = '#ffeb3b';
        ctx.globalAlpha = f.alpha;
        ctx.fillRect(f.x, f.y, f.r * 2.5, f.r * 2.5); // Square firefly
        
        // Blocky square aura
        ctx.fillStyle = 'rgba(255, 235, 59, 0.15)';
        ctx.fillRect(f.x - f.r * 2, f.y - f.r * 2, f.r * 6, f.r * 6);
      });
      ctx.globalAlpha = 1.0;

      animationId = requestAnimationFrame(draw);
    };

    draw();

    // Start menu background BGM
    audio.startBGM(0);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleToggleBGM = () => {
    const updated = { ...settings, bgmOn: !settings.bgmOn };
    onUpdateSettings(updated);
    audio.setSettings(updated.bgmOn, updated.sfxOn);
    if (updated.bgmOn) {
      audio.startBGM(0);
    } else {
      audio.stopBGM();
    }
  };

  const handleToggleSFX = () => {
    const updated = { ...settings, sfxOn: !settings.sfxOn };
    onUpdateSettings(updated);
    audio.setSettings(updated.bgmOn, updated.sfxOn);
    if (updated.sfxOn) {
      audio.playEmerald();
    }
  };

  const handleDifficultySelect = (diff: Difficulty) => {
    audio.playUpgrade();
    onStartNewGame(diff);
  };

  return (
    <div id="main_menu_container" className="relative w-full h-screen overflow-hidden flex flex-col justify-between items-center text-white select-none bg-minecraft-dirt">
      {/* Background Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover z-0" />

      {/* Audio Controls Top-Right */}
      <div id="audio_toggles_container" className="absolute top-4 right-4 z-10 flex gap-3">
        <button
          id="toggle_bgm_btn"
          onClick={handleToggleBGM}
          className="p-3 minecraft-btn flex items-center justify-center rounded-none hover:scale-105"
          title="BGM ON/OFF"
        >
          {settings.bgmOn ? <Volume2 className="w-5 h-5 text-emerald-400" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
        </button>
        <button
          id="toggle_sfx_btn"
          onClick={handleToggleSFX}
          className="p-3 minecraft-btn flex items-center justify-center rounded-none hover:scale-105"
          title="効果音 ON/OFF"
        >
          {settings.sfxOn ? <Volume2 className="w-5 h-5 text-yellow-400" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
        </button>
      </div>

      {/* Main Content Wrapper (Splits into 2 columns on larger screens) */}
      <div id="menu_content_wrapper" className="z-10 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-10 w-full max-w-5xl px-4 py-4 my-auto overflow-y-auto scrollbar-thin max-h-[85vh]">
        
        {/* Left Column: Title & Action Buttons */}
        <div id="menu_left_column" className="flex flex-col items-center lg:items-start text-center lg:text-left max-w-sm w-full gap-5">
          
          {/* Title Header */}
          <div id="title_header" className="font-pixel">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="flex flex-col items-center lg:items-start"
            >
              {/* App Logo/Icon */}
              <motion.img
                src="/src/assets/images/app_icon_1782782170355.jpg"
                alt="Village Defense Icon"
                referrerPolicy="no-referrer"
                whileHover={{ scale: 1.05, rotate: 2 }}
                className="w-24 h-24 md:w-28 md:h-28 rounded-xl border-4 border-slate-700 bg-slate-900 shadow-2xl mb-4 self-center lg:self-start object-cover cursor-pointer"
              />
              
              <div className="flex items-center gap-2 px-3 py-1 bg-emerald-950/80 border-2 border-emerald-500/60 mb-2 text-emerald-400 text-xs md:text-sm uppercase tracking-wider">
                <Shield className="w-4 h-4 animate-bounce" /> VILLAGE DEFENSE
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 via-amber-200 to-amber-500 minecraft-shadow font-pixel leading-tight">
                村人 VS 襲撃者
              </h1>
              <p className="mt-2 text-slate-300 text-xs md:text-sm max-w-xs tracking-wider bg-slate-950/60 p-2 border border-slate-800">
                頼れる村人やゴーレムを集結させ、襲いかかるピリジャーやラヴェジャーの軍勢から村を守り抜け！
              </p>
            </motion.div>
          </div>

          {/* Main Options */}
          <div id="main_options_container" className="w-full max-w-xs font-pixel">
            <AnimatePresence mode="wait">
              {!showDifficultySelect ? (
                <motion.div
                  key="menu-buttons"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full flex flex-col gap-2.5"
                >
                  {/* Continue button */}
                  {hasSavedGame && (
                    <button
                      id="menu_continue_btn"
                      onClick={() => {
                        audio.playUpgrade();
                        onContinueGame();
                      }}
                      className="w-full py-2 px-4 minecraft-btn text-base font-bold text-center text-emerald-300 hover:scale-102 flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-4 h-4 fill-current" /> 続きから再開
                    </button>
                  )}

                  {/* 2x2 Button Layout: 2 buttons horizontally, 2 buttons vertically */}
                  <div className="grid grid-cols-2 gap-2 w-full">
                    {/* Start new game */}
                    <button
                      id="menu_start_new_btn"
                      onClick={() => {
                        audio.playUpgrade();
                        setShowDifficultySelect(true);
                      }}
                      className={`py-2 px-2.5 minecraft-btn text-sm md:text-base font-bold text-center hover:scale-102 flex items-center justify-center gap-1 ${
                        hasSavedGame
                          ? 'text-slate-200'
                          : 'text-yellow-300 font-extrabold'
                      }`}
                    >
                      {!hasSavedGame && <Play className="w-4 h-4 fill-current" />}
                      <span>防衛開始</span>
                    </button>

                    {/* How to play */}
                    <button
                      id="menu_how_to_btn"
                      onClick={() => {
                        audio.playHit();
                        setShowHowToPlay(true);
                      }}
                      className="py-2 px-2.5 minecraft-btn text-sm md:text-base font-bold text-center hover:scale-102 text-slate-200 flex items-center justify-center gap-1"
                    >
                      <HelpCircle className="w-4 h-4 text-sky-400" />
                      <span>遊び方</span>
                    </button>

                    {/* High Scores */}
                    <button
                      id="menu_ranking_btn"
                      onClick={() => {
                        audio.playHit();
                        setShowHighScores(true);
                      }}
                      className="py-2 px-2.5 minecraft-btn text-sm md:text-base font-bold text-center hover:scale-102 text-slate-200 flex items-center justify-center gap-1"
                    >
                      <Award className="w-4 h-4 text-yellow-400" />
                      <span>スコア</span>
                    </button>

                    {/* Settings */}
                    <button
                      id="menu_settings_btn"
                      onClick={() => {
                        audio.playHit();
                        setShowSettings(true);
                      }}
                      className="py-2 px-2.5 minecraft-btn text-sm md:text-base font-bold text-center hover:scale-102 text-slate-200 flex items-center justify-center gap-1"
                    >
                      <Settings className="w-4 h-4 text-purple-400" />
                      <span>設定</span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="difficulty-select"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full flex flex-col gap-2 bg-slate-950/80 p-4 border-4 border-slate-700/80"
                >
                  <h2 className="text-center font-bold text-base tracking-widest text-amber-300 mb-1 font-pixel">
                    難易度を選択してください
                  </h2>
                  <button
                    id="diff_easy_btn"
                    onClick={() => handleDifficultySelect('easy')}
                    className="w-full py-1.5 px-3 minecraft-btn text-xs font-bold flex justify-between items-center text-emerald-300"
                  >
                    <span>かんたん</span>
                    <span className="text-[10px] text-slate-300 font-normal">ライフ 30 | 400💎</span>
                  </button>
                  <button
                    id="diff_normal_btn"
                    onClick={() => handleDifficultySelect('normal')}
                    className="w-full py-1.5 px-3 minecraft-btn text-xs font-bold flex justify-between items-center text-sky-300"
                  >
                    <span>ふつう</span>
                    <span className="text-[10px] text-slate-300 font-normal">ライフ 20 | 200💎</span>
                  </button>
                  <button
                    id="diff_hard_btn"
                    onClick={() => handleDifficultySelect('hard')}
                    className="w-full py-1.5 px-3 minecraft-btn text-xs font-bold flex justify-between items-center text-orange-300"
                  >
                    <span>むずかしい</span>
                    <span className="text-[10px] text-slate-300 font-normal">ライフ 10 | 150💎</span>
                  </button>
                  <button
                    id="diff_hardcore_btn"
                    onClick={() => handleDifficultySelect('hardcore')}
                    className="w-full py-1.5 px-3 minecraft-btn text-xs font-bold flex justify-between items-center text-rose-400"
                  >
                    <span className="tracking-wide">ハードコア</span>
                    <span className="text-[10px] text-slate-300 font-normal">ライフ 1 | 100💎</span>
                  </button>
                  <button
                    id="diff_cancel_btn"
                    onClick={() => {
                      audio.playHit();
                      setShowDifficultySelect(false);
                    }}
                    className="mt-1 text-xs text-slate-400 hover:text-white underline text-center font-pixel cursor-pointer"
                  >
                    戻る
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Maps Visual Panel (Visible Directly on the Menu!) */}
        <div id="menu_right_column" className="w-full max-w-lg flex flex-col gap-2.5 font-pixel bg-slate-950/85 p-3.5 border-4 border-slate-700/80 shadow-2xl">
          <div className="flex justify-between items-center border-b-2 border-slate-800 pb-1">
            <h3 className="text-sm md:text-base font-black text-amber-300 tracking-wider flex items-center gap-1.5">
              <Map className="w-4 h-4 text-sky-400 animate-pulse" /> 防衛マップ (STAGE 1 - 6)
            </h3>
            <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 border leading-none">
              全30 WAVE
            </span>
          </div>

          {/* Interactive Mini Map Previews */}
          <div id="menu_maps_grid" className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[190px] md:max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
            {STAGES.map((stage, idx) => (
              <div 
                key={idx}
                className="bg-slate-900 border-2 border-slate-700 p-1.5 flex flex-col justify-between hover:border-yellow-500 hover:scale-102 transition-all cursor-pointer"
                onClick={() => {
                  audio.playHit();
                  setShowMapModal(true);
                }}
                title="タップして詳細マップを表示"
              >
                {/* Stage Index & Name */}
                <div className="flex justify-between items-center mb-1 gap-1">
                  <span className="text-[8px] bg-slate-800 px-1 py-0.5 text-slate-300 font-bold border leading-none scale-95 shrink-0">
                    S{idx + 1}
                  </span>
                  <span className="text-[9px] font-bold text-slate-200 leading-none truncate max-w-[55px]">
                    {stage.jpName}
                  </span>
                </div>

                {/* SVG path thumbnail */}
                <div className="relative w-full aspect-[8/5] bg-slate-950 border border-slate-800 overflow-hidden pointer-events-none">
                  <svg
                    viewBox="0 0 800 500"
                    className="w-full h-full"
                    style={{ imageRendering: 'pixelated' }}
                  >
                    <rect width="800" height="500" fill={stage.colors.bg} />
                    
                    {/* Path Border */}
                    <polyline
                      points={stage.waypoints.map(wp => wp.join(',')).join(' ')}
                      fill="none"
                      stroke={stage.colors.pathBorder}
                      strokeWidth="65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Path Center */}
                    <polyline
                      points={stage.waypoints.map(wp => wp.join(',')).join(' ')}
                      fill="none"
                      stroke={stage.colors.path}
                      strokeWidth="50"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Start (S) */}
                    <circle
                      cx={stage.waypoints[0][0]}
                      cy={stage.waypoints[0][1]}
                      r="28"
                      fill="#ff1744"
                    />

                    {/* Goal (G) */}
                    <circle
                      cx={stage.waypoints[stage.waypoints.length - 1][0]}
                      cy={stage.waypoints[stage.waypoints.length - 1][1]}
                      r="28"
                      fill="#4caf50"
                    />
                  </svg>
                  
                  {/* Wave label overlay */}
                  <div className="absolute bottom-0.5 right-0.5 bg-black/80 px-1 py-0.5 text-[8px] text-amber-400 font-bold leading-none scale-90 origin-bottom-right">
                    W{idx * 5 + 1}-{idx * 5 + 5}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[9px] text-slate-400 text-center leading-normal">
            ※ 5ウェーブ毎にマップ自動移行。マップをタップで拡大図と障害物情報を表示。
          </p>
        </div>

      </div>

      {/* FOOTER credit */}
      <div id="footer_credit" className="z-10 pb-4 text-[10px] text-slate-500 font-pixel tracking-widest uppercase">
        © 2026 VILLAGE DEFENSE
      </div>

      {/* HOW TO PLAY MODAL */}
      <AnimatePresence>
        {showHowToPlay && (
          <motion.div
            id="how_to_modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-md z-30 flex items-center justify-center p-4 font-pixel"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="minecraft-panel-dark p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl relative scrollbar-thin text-slate-300"
            >
              <h2 className="text-3xl font-bold text-amber-300 border-b-4 border-slate-700 pb-3 mb-4 flex items-center gap-2 font-pixel">
                <HelpCircle className="w-6 h-6 text-sky-400" /> 村人 VS 襲撃者の遊び方
              </h2>
              
              <div className="space-y-4 text-lg leading-relaxed font-pixel">
                <div>
                  <h3 className="font-bold text-slate-100 flex items-center gap-1.5 mb-1 text-xl">
                    <span className="w-1.5 h-4 bg-emerald-500"></span> ゲームの目的
                  </h3>
                  <p className="text-slate-300 text-base">
                    あなたは村長となり、一本道を進んでくる襲撃者（ピリジャー）の軍勢から村のゴールを守り抜きます。
                    敵がゴールに到達するとライフが減り、ライフが0になるとゲームオーバーです。
                    全30ウェーブを耐え抜くとエンディングを迎え、ゲームクリアとなります！
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-100 flex items-center gap-1.5 mb-1 text-xl">
                    <span className="w-1.5 h-4 bg-emerald-500"></span> 村人の配置ルール
                  </h3>
                  <p className="mb-2 text-slate-300 text-base">
                    村人には<strong>「後衛支援型」</strong>と<strong>「前衛近接型（ブロック）」</strong>の2種類が存在します。
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2 font-pixel">
                    <div className="bg-slate-950/80 p-3 rounded-none border-2 border-slate-700">
                      <h4 className="font-bold text-sky-300 text-base mb-1">後衛型（通路以外のマスに配置）</h4>
                      <ul className="list-disc pl-4 text-sm space-y-1 text-slate-400">
                        <li><strong>農民 (Cost: 50)</strong> : 数秒ごとに自動でエメラルドを生産</li>
                        <li><strong>弓兵 (Cost: 100)</strong> : 遠距離の敵を狙撃</li>
                        <li><strong>鍛冶屋 (Cost: 200)</strong> : 隣接マスの味方の攻撃力をアップ</li>
                        <li><strong>聖職者 (Cost: 180)</strong> : 射程内の傷ついた味方を自動回復</li>
                      </ul>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-none border-2 border-slate-700">
                      <h4 className="font-bold text-orange-300 text-base mb-1">前衛型（通路のマスに配置）</h4>
                      <ul className="list-disc pl-4 text-sm space-y-1 text-slate-400">
                        <li><strong>剣士 (Cost: 150)</strong> : 敵を1体ブロックし、高火力の近接攻撃を行います。</li>
                        <li><strong>アイアンゴーレム (Cost: 500)</strong> : 敵を最大3体ブロック。高いHPを持ち、範囲攻撃で敵を叩き潰します。</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-slate-100 flex items-center gap-1.5 mb-1 text-xl">
                    <span className="w-1.5 h-4 bg-emerald-500"></span> 村人の強化（最大Lv5）
                  </h3>
                  <p className="text-slate-300 text-base">
                    配置した村人はエメラルドを使って最大レベル5まで強化できます。
                    レベルアップすると、攻撃力・射程・HP・攻撃速度が大幅に向上します。
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-100 flex items-center gap-1.5 mb-1 text-xl">
                    <span className="w-1.5 h-4 bg-emerald-500"></span> 4つの戦術スキル（画面右下）
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-slate-400 text-sm">
                    <li><strong>村人集合 (Cooldown 45s)</strong>: 15秒間、すべての村人の攻撃速度が1.5倍に！</li>
                    <li><strong>ゴーレム召喚 (Cooldown 60s)</strong>: 通路上に一時的に強固なゴーレムを20秒間配置！</li>
                    <li><strong>回復 (Cooldown 40s)</strong>: 全味方のHPを50%回復！</li>
                    <li><strong>エメラルドラッシュ (Cooldown 90s)</strong>: 30秒間、敵撃破と農民からのエメラルド獲得量が2倍に！</li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold text-slate-100 flex items-center gap-1.5 mb-1 text-xl">
                    <span className="w-1.5 h-4 bg-emerald-500"></span> 敵キャラクター
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-slate-400 text-sm">
                    <li><strong>ピリジャー</strong>: 標準的なスピード、クロスボウを撃つ。</li>
                    <li><strong>ヴィンディケーター</strong>: 高い攻撃力と移動速度、斧を振り回す。</li>
                    <li><strong>エヴォーカー</strong>: 射程内に入った村人をスタンさせ行動不能にする。</li>
                    <li><strong>ラヴェジャー (ボス)</strong>: 10ウェーブごとに登場する超強力な巨大獣。</li>
                  </ul>
                </div>
              </div>

              <div className="mt-6 border-t-4 border-slate-700 pt-4 flex justify-end">
                <button
                  id="how_to_close_btn"
                  onClick={() => {
                    audio.playHit();
                    setShowHowToPlay(false);
                  }}
                  className="px-6 py-2 minecraft-btn text-xl font-bold cursor-pointer"
                >
                  閉じる
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SETTINGS MODAL */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            id="settings_modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-md z-30 flex items-center justify-center p-4 font-pixel"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="minecraft-panel-dark p-6 max-w-sm w-full shadow-2xl text-slate-300"
            >
              <h2 className="text-2xl font-bold text-amber-300 border-b-4 border-slate-700 pb-3 mb-5 flex items-center gap-2 font-pixel">
                <Settings className="w-5 h-5 text-purple-400" /> 環境設定
              </h2>

              <div className="space-y-4 font-pixel">
                <div className="flex justify-between items-center bg-slate-950/80 p-3 border-2 border-slate-700">
                  <span className="font-bold text-slate-200 text-lg">BGM (BGM音量)</span>
                  <button
                    id="setting_toggle_bgm"
                    onClick={handleToggleBGM}
                    className={`px-4 py-1.5 minecraft-btn text-base font-bold ${
                      settings.bgmOn ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {settings.bgmOn ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex justify-between items-center bg-slate-950/80 p-3 border-2 border-slate-700">
                  <span className="font-bold text-slate-200 text-lg">効果音 (SFX)</span>
                  <button
                    id="setting_toggle_sfx"
                    onClick={handleToggleSFX}
                    className={`px-4 py-1.5 minecraft-btn text-base font-bold ${
                      settings.sfxOn ? 'text-yellow-400' : 'text-slate-500'
                    }`}
                  >
                    {settings.sfxOn ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex justify-between items-center bg-slate-950/80 p-3 border-2 border-slate-700">
                  <span className="font-bold text-slate-200 text-lg">範囲表示 (RANGE)</span>
                  <button
                    id="setting_toggle_range"
                    onClick={() => {
                      audio.playHit();
                      onUpdateSettings({ ...settings, showRanges: !settings.showRanges });
                    }}
                    className={`px-4 py-1.5 minecraft-btn text-base font-bold ${
                      settings.showRanges ? 'text-purple-400' : 'text-slate-500'
                    }`}
                  >
                    {settings.showRanges ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              <div className="mt-6 border-t-4 border-slate-700 pt-4 flex justify-end">
                <button
                  id="settings_close_btn"
                  onClick={() => {
                    audio.playHit();
                    setShowSettings(false);
                  }}
                  className="px-6 py-2 minecraft-btn text-xl font-bold cursor-pointer"
                >
                  閉じる
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HIGH SCORES MODAL */}
      <AnimatePresence>
        {showHighScores && (
          <motion.div
            id="high_scores_modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-md z-30 flex items-center justify-center p-4 font-pixel"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="minecraft-panel-dark p-6 max-w-md w-full shadow-2xl text-slate-300"
            >
              <h2 className="text-2xl font-bold text-amber-300 border-b-4 border-slate-700 pb-3 mb-5 flex items-center gap-2 font-pixel">
                <Award className="w-5 h-5 text-yellow-400" /> ハイスコア記録
              </h2>

              <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                {highScores.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-lg font-pixel">
                    ハイスコアの記録はまだありません。
                  </div>
                ) : (
                  highScores.map((score, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950/80 p-3 border-2 border-slate-700 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3 font-pixel">
                        <span className={`text-xl font-bold w-6 text-center ${
                          idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-slate-300' : idx === 2 ? 'text-amber-600' : 'text-slate-500'
                        }`}>
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-200 text-lg flex items-center gap-2 leading-none">
                            <span>Score: {score.score.toLocaleString()}</span>
                            <span className="text-xs px-1.5 py-0.5 border border-slate-600 bg-slate-900 font-bold text-slate-400">
                              {score.difficulty === 'easy' ? 'かんたん' : score.difficulty === 'normal' ? 'ふつう' : score.difficulty === 'hard' ? 'むずい' : '地獄'}
                            </span>
                          </div>
                          <div className="text-sm text-slate-400 mt-1 leading-none">
                            到達ウェーブ: {score.wave} | 撃破数: {score.kills}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-500">
                        {score.date}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-6 border-t-4 border-slate-700 pt-4 flex justify-end">
                <button
                  id="high_scores_close_btn"
                  onClick={() => {
                    audio.playHit();
                    setShowHighScores(false);
                  }}
                  className="px-6 py-2 minecraft-btn text-xl font-bold cursor-pointer"
                >
                  閉じる
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Map display modal */}
      <MapDisplayModal
        isOpen={showMapModal}
        onClose={() => setShowMapModal(false)}
        currentWave={0}
        isInGame={false}
        currentStageIndex={0}
      />
    </div>
  );
}
