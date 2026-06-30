import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Map, X, Lock, CheckCircle, PlayCircle, Shield, Award, Sparkles } from 'lucide-react';
import { STAGES, MapData } from '../utils/maps';

interface MapDisplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWave: number;
  isInGame: boolean;
  currentStageIndex: number;
}

const STAGE_DESCRIPTIONS: { [key: string]: string } = {
  grassland: '遮蔽物が少なく、基本的な防衛が試される平原の村。最初の5ウェーブ。',
  forest: '豊かな木々に囲まれた、入り組んだ通路。防衛戦術が重要となる深い森。',
  snow: '雪と氷や岩が道を阻む極寒の土地。厳しい冬の寒さを乗り越えろ。',
  desert: 'サボテンと古代の砂漠の遺跡が散りばめられた、複雑に蛇行する遺跡地帯。',
  nether: '地獄の砦。溶岩が湧き出し、進路が長く入り組んだ超難関の暗黒エリア。',
  end: '果ての世界。黒石の柱がそびえ、最後のラヴェジャー軍団が襲来する最後の要塞。'
};

const STAGE_OBSTACLE_EMOJIS: { [key: string]: string } = {
  tree: '🌳',
  rock: '🪨',
  ice: '❄️',
  cactus: '🌵',
  ruins: '🏛️',
  lava: '🔥',
  glowstone: '✨',
  quartz: '💎',
  obsidian: '🧱',
  chorus: '🌿'
};

export default function MapDisplayModal({
  isOpen,
  onClose,
  currentWave,
  isInGame,
  currentStageIndex
}: MapDisplayModalProps) {
  
  const getStageStatus = (index: number) => {
    if (!isInGame) {
      return {
        label: `STAGE ${index + 1}`,
        colorClass: 'text-slate-400 bg-slate-900 border-2 border-slate-700',
        icon: <Map className="w-4 h-4 text-sky-400" />,
        state: 'preview'
      };
    }

    // Determine status based on active stage index
    if (index < currentStageIndex) {
      return {
        label: 'クリア済',
        colorClass: 'text-emerald-400 bg-emerald-950 border-2 border-emerald-600',
        icon: <CheckCircle className="w-4 h-4 text-emerald-400" />,
        state: 'cleared'
      };
    } else if (index === currentStageIndex) {
      return {
        label: '防衛中',
        colorClass: 'text-yellow-400 bg-amber-950 border-2 border-yellow-500 animate-pulse',
        icon: <PlayCircle className="w-4 h-4 text-yellow-400" />,
        state: 'active'
      };
    } else {
      return {
        label: 'ロック',
        colorClass: 'text-slate-500 bg-slate-950 border-2 border-slate-900',
        icon: <Lock className="w-4 h-4 text-slate-500" />,
        state: 'locked'
      };
    }
  };

  const getWaveRangeLabel = (index: number) => {
    const start = index * 5 + 1;
    const end = (index + 1) * 5;
    return `WAVE ${start} - ${end}`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id="map_display_modal_overlay"
          className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            id="map_display_modal_content"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="minecraft-panel p-6 max-w-4xl w-full shadow-2xl relative my-8 text-slate-800 font-pixel"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              id="map_modal_close_btn"
              onClick={onClose}
              className="absolute top-4 right-4 p-2 minecraft-btn text-slate-100 cursor-pointer w-10 h-10 flex items-center justify-center text-xl font-bold"
            >
              X
            </button>

            {/* Header */}
            <div className="mb-6 flex items-start gap-3">
              <div className="p-2.5 bg-sky-950 border-2 border-sky-600 text-sky-400">
                <Map className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-3xl font-black text-amber-700 tracking-wider minecraft-shadow-amber">
                  防衛マップ一覧
                </h2>
                <p className="text-slate-700 text-base mt-1">
                  全30ウェーブ！5ウェーブ毎に、次のステージへ自動で防衛ラインが移行します。
                </p>
              </div>
            </div>

            {/* Maps Grid */}
            <div id="maps_grid_container" className="grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin">
              {STAGES.map((stage, idx) => {
                const status = getStageStatus(idx);
                const isLocked = status.state === 'locked';
                const isActive = status.state === 'active';
                const isCleared = status.state === 'cleared';

                return (
                  <div
                    key={idx}
                    className={`p-4 border-4 flex flex-col justify-between transition-all ${
                      isActive
                        ? 'bg-slate-100 border-yellow-500 shadow-md'
                        : isCleared
                        ? 'bg-emerald-50/70 border-emerald-600/60'
                        : isLocked
                        ? 'bg-slate-200 border-slate-400 opacity-60'
                        : 'bg-slate-50 border-slate-400'
                    }`}
                  >
                    {/* Stage Header */}
                    <div className="flex justify-between items-center mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-slate-800 px-2 py-0.5 text-slate-100 font-bold border">
                          STAGE {idx + 1}
                        </span>
                        <h3 className="font-bold text-lg text-slate-900 leading-none">
                          {stage.jpName}
                        </h3>
                      </div>

                      <div className={`flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold ${status.colorClass}`}>
                        {status.icon}
                        <span>{status.label}</span>
                      </div>
                    </div>

                    {/* Stage Description & Range */}
                    <div className="mb-3 text-xs flex justify-between items-center bg-white/80 p-2 border-2 border-slate-300">
                      <span className="text-slate-600 max-w-[70%] leading-relaxed">
                        {STAGE_DESCRIPTIONS[stage.theme] || ''}
                      </span>
                      <span className="text-base font-bold text-amber-600 whitespace-nowrap">
                        {getWaveRangeLabel(idx)}
                      </span>
                    </div>

                    {/* SVG Map Path Preview */}
                    <div className="relative w-full aspect-[8/5] bg-slate-950 border-4 border-slate-850 overflow-hidden">
                      <svg
                        viewBox="0 0 800 500"
                        className="w-full h-full"
                        style={{ imageRendering: 'pixelated' }}
                      >
                        {/* Map Background */}
                        <rect width="800" height="500" fill={stage.colors.bg} />

                        {/* grid lines for style */}
                        <g stroke="rgba(255,255,255,0.03)" strokeWidth="1">
                          {Array.from({ length: 16 }).map((_, i) => (
                            <line key={`x-${i}`} x1={i * 50} y1={0} x2={i * 50} y2={500} />
                          ))}
                          {Array.from({ length: 10 }).map((_, i) => (
                            <line key={`y-${i}`} x1={0} y1={i * 50} x2={800} y2={i * 50} />
                          ))}
                        </g>

                        {/* Path Border Glow */}
                        <polyline
                          points={stage.waypoints.map(wp => wp.join(',')).join(' ')}
                          fill="none"
                          stroke={stage.colors.pathBorder}
                          strokeWidth="50"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.9"
                        />

                        {/* Path Center Track */}
                        <polyline
                          points={stage.waypoints.map(wp => wp.join(',')).join(' ')}
                          fill="none"
                          stroke={stage.colors.path}
                          strokeWidth="42"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {/* Obstacles */}
                        {stage.obstacles.map((obs, oIdx) => (
                          <g key={oIdx}>
                            <rect
                              x={obs.x * 50 + 6}
                              y={obs.y * 50 + 6}
                              width="38"
                              height="38"
                              rx="0"
                              fill="rgba(0,0,0,0.35)"
                              stroke={stage.colors.accent}
                              strokeWidth="2"
                            />
                            <text
                              x={obs.x * 50 + 25}
                              y={obs.y * 50 + 33}
                              textAnchor="middle"
                              fontSize="22"
                            >
                              {STAGE_OBSTACLE_EMOJIS[obs.type] || '📦'}
                            </text>
                          </g>
                        ))}

                        {/* Start (S) Icon */}
                        <circle
                          cx={stage.waypoints[0][0]}
                          cy={stage.waypoints[0][1]}
                          r="16"
                          fill="#ff1744"
                          stroke="#ffffff"
                          strokeWidth="3"
                        />
                        <text
                          x={stage.waypoints[0][0]}
                          y={stage.waypoints[0][1] + 5}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="14"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          S
                        </text>

                        {/* Goal (G) Icon */}
                        <circle
                          cx={stage.waypoints[stage.waypoints.length - 1][0]}
                          cy={stage.waypoints[stage.waypoints.length - 1][1]}
                          r="16"
                          fill="#4caf50"
                          stroke="#ffffff"
                          strokeWidth="3"
                        />
                        <text
                          x={stage.waypoints[stage.waypoints.length - 1][0]}
                          y={stage.waypoints[stage.waypoints.length - 1][1] + 5}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="14"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          G
                        </text>
                      </svg>

                      {/* Overlays for Locked state */}
                      {isLocked && (
                        <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center backdrop-blur-[1px]">
                          <Lock className="w-8 h-8 text-slate-500 mb-1" />
                          <span className="text-xs text-slate-400 font-bold">LOCKED</span>
                        </div>
                      )}

                      {/* Current active glowing label */}
                      {isActive && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-amber-500 text-slate-950 text-xs font-bold animate-pulse flex items-center gap-1 shadow-md border border-amber-600">
                          <Sparkles className="w-2.5 h-2.5 fill-current" /> DEFENDING
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t-4 border-slate-300 flex justify-end">
              <button
                id="map_modal_footer_close_btn"
                onClick={onClose}
                className="px-6 py-2 minecraft-btn text-base font-bold text-slate-200"
              >
                閉じる
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
