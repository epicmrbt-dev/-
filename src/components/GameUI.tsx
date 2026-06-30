import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Heart,
  Gem,
  Swords,
  Pause,
  Play,
  ArrowUp,
  Trash2,
  Zap,
  RotateCcw,
  Home,
  Shield,
  Clock,
  Skull,
  Award,
  Map,
  Eye,
  EyeOff
} from 'lucide-react';
import { Villager, VillagerType, GameStats, Difficulty } from '../types';
import { audio } from '../utils/audio';
import MapDisplayModal from './MapDisplayModal';

// Detailed description of each unit for hover tips
interface UnitShopItem {
  type: VillagerType;
  name: string;
  cost: number;
  desc: string;
  isMelee: boolean; // placed on path or ground
}

const SHOP_ITEMS: UnitShopItem[] = [
  { type: 'farmer', name: '農民', cost: 50, desc: 'エメラルドを自動生産する（通路外に配置）', isMelee: false },
  { type: 'archer', name: '弓兵', cost: 100, desc: '遠距離の敵を弓矢で射撃する（通路外に配置）', isMelee: false },
  { type: 'swordsman', name: '剣士', cost: 150, desc: '敵1体をブロックして高火力近接攻撃（通路上に配置）', isMelee: true },
  { type: 'blacksmith', name: '鍛冶屋', cost: 200, desc: '周囲の味方の攻撃力をアップする（通路外に配置）', isMelee: false },
  { type: 'cleric', name: '聖職者', cost: 180, desc: '周囲の傷ついた味方を魔法で回復する（通路外に配置）', isMelee: false },
  { type: 'golem', name: 'ゴーレム', cost: 500, desc: '敵3体をブロックし、高耐久・範囲なぎ払い攻撃（通路上に配置）', isMelee: true }
];

interface GameUIProps {
  stats: GameStats;
  villagers: Villager[];
  selectedVillager: Villager | null;
  placingType: VillagerType | null;
  speedMultiplier: number;
  waveCooldown: number;
  waveInProgress: boolean;
  tempGolemActive: boolean;
  skillCooldowns: {
    rally: number;
    golem: number;
    heal: number;
    rush: number;
  };
  skillActiveDurations: {
    rally: number;
    rush: number;
  };
  onSelectShopItem: (type: VillagerType | null) => void;
  onUpgradeSelected: () => void;
  onSellSelected: () => void;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onStartNextWave: () => void;
  onTriggerRallySkill: () => void;
  onTriggerGolemSkill: () => void;
  onTriggerHealSkill: () => void;
  onTriggerRushSkill: () => void;
  onRestartGame: () => void;
  onExitToMenu: () => void;
  stageName: string;
  children?: React.ReactNode;
}

export default function GameUI({
  stats,
  villagers,
  selectedVillager,
  placingType,
  speedMultiplier,
  waveCooldown,
  waveInProgress,
  tempGolemActive,
  skillCooldowns,
  skillActiveDurations,
  onSelectShopItem,
  onUpgradeSelected,
  onSellSelected,
  onTogglePause,
  onToggleSpeed,
  onStartNextWave,
  onTriggerRallySkill,
  onTriggerGolemSkill,
  onTriggerHealSkill,
  onTriggerRushSkill,
  onRestartGame,
  onExitToMenu,
  stageName,
  children
}: GameUIProps) {
  
  const [showMapModal, setShowMapModal] = useState(false);
  const [isShopVisible, setIsShopVisible] = useState(true);
  
  // Calculate upgrade cost
  const getUpgradeCost = (v: Villager) => {
    return v.level * 100; // Lv1->2 costs 100, Lv2->3 costs 200, etc.
  };

  // Calculate sell refund
  const getSellRefund = (v: Villager) => {
    let baseCost = 50;
    if (v.type === 'archer') baseCost = 100;
    if (v.type === 'swordsman') baseCost = 150;
    if (v.type === 'blacksmith') baseCost = 200;
    if (v.type === 'cleric') baseCost = 180;
    if (v.type === 'golem') baseCost = 500;

    // Invested cost
    let invested = baseCost;
    for (let i = 1; i < v.level; i++) {
      invested += i * 100;
    }
    return Math.floor(invested * 0.7);
  };

  return (
    <div id="game_ui_container" className="w-full flex flex-col gap-3 font-pixel text-white select-none pointer-events-none">
      
      {/* 1. TOP HUD (STATS & CONTROLS) */}
      <div id="top_hud_bar" className="w-full minecraft-panel-dark border-b-4 border-slate-900 p-3 flex justify-between items-center pointer-events-auto shadow-md">
        
        {/* Left Stats Section */}
        <div id="hud_left_stats" className="flex items-center gap-4">
          {/* Stage Name & Level */}
          <div className="flex items-center gap-2">
            <div className="flex flex-col">
              <span className="text-xs uppercase text-slate-400 leading-none">現在地</span>
              <span className="text-base font-bold text-amber-300 leading-none mt-1">{stageName}</span>
            </div>
            <button
              id="hud_map_display_btn"
              onClick={() => {
                audio.playHit();
                setShowMapModal(true);
              }}
              className="p-1 minecraft-btn text-amber-400 hover:text-amber-300 transition-all cursor-pointer flex items-center justify-center pointer-events-auto"
              title="マップ一覧を表示"
            >
              <Map className="w-4 h-4" />
            </button>
          </div>

          {/* Lives */}
          <div id="stat_lives" className="flex items-center gap-1 px-3 py-1 bg-red-950/80 border-2 border-red-700 text-red-400 text-lg">
            <Heart className={`w-5 h-5 fill-current ${stats.lives <= 5 ? 'animate-pulse' : ''}`} />
            <span className="font-bold">{stats.lives}</span>
          </div>

          {/* Emeralds */}
          <div id="stat_emeralds" className="flex items-center gap-1 px-3 py-1 bg-emerald-950/80 border-2 border-emerald-600 text-emerald-400 text-lg">
            <Gem className={`w-5 h-5 fill-current ${skillActiveDurations.rush > 0 ? 'animate-bounce' : ''}`} />
            <span className="font-bold text-emerald-300">{stats.emeralds}</span>
            {skillActiveDurations.rush > 0 && (
              <span className="text-xs font-bold bg-amber-400 text-slate-950 px-1 ml-1 animate-pulse">2倍!</span>
            )}
          </div>

          {/* Wave */}
          <div id="stat_wave" className="flex items-center gap-1 px-3 py-1 bg-slate-950/80 border-2 border-slate-700 text-yellow-300 text-lg">
            <Swords className="w-5 h-5" />
            <span className="font-bold text-[#55ff55] minecraft-shadow">WAVE {stats.wave} / 30</span>
          </div>

          {/* Kills */}
          <div id="stat_kills" className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-slate-950/80 border-2 border-slate-800 text-slate-300 text-base">
            <Skull className="w-4 h-4" />
            <span className="font-medium">KILLS: {stats.kills}</span>
          </div>
        </div>

        {/* Right Controls Section */}
        <div id="hud_right_controls" className="flex items-center gap-2">
          
          {/* Wave Next Button */}
          {!waveInProgress && (
            <button
              id="next_wave_btn"
              onClick={onStartNextWave}
              className="px-4 py-2 minecraft-btn text-base text-yellow-300 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Swords className="w-4 h-4 fill-current" />
              <span>襲撃開始 ({waveCooldown > 0 ? `${Math.ceil(waveCooldown)}秒` : '即時'})</span>
            </button>
          )}

          {/* Pause Toggle */}
          <button
            id="pause_toggle_btn"
            onClick={onTogglePause}
            className="p-2 minecraft-btn text-slate-200 cursor-pointer"
            title={stats.isPaused ? '再開' : '一時停止'}
          >
            {stats.isPaused ? <Play className="w-4 h-4 fill-current text-emerald-400" /> : <Pause className="w-4 h-4" />}
          </button>

          {/* Game Speed Toggle */}
          <button
            id="speed_toggle_btn"
            onClick={onToggleSpeed}
            className="px-3 py-1.5 minecraft-btn text-slate-200 text-base flex items-center gap-1 cursor-pointer"
            title="倍速切替"
          >
            <span>{speedMultiplier}x</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN MIDDLE CANVAS & OVERLAYS */}
      <div id="middle_canvas_area" className="relative w-full pointer-events-auto">
        {/* Render the gameplay canvas */}
        {children}

        {/* Overlays (Pause, Game Over, Game Clear) placed absolutely over the canvas area */}
        <div id="middle_alerts_container" className="absolute inset-0 flex items-center justify-center pointer-events-none p-4 z-20">
          
          {/* A. PAUSE MODAL */}
          {stats.isPaused && !stats.isGameOver && !stats.isGameClear && (
            <div id="pause_overlay" className="minecraft-panel-dark p-6 w-full max-w-xs shadow-2xl pointer-events-auto text-center border-4 border-slate-700">
              <h3 className="text-2xl font-bold text-amber-400 mb-2 flex items-center justify-center gap-2">
                <Pause className="w-5 h-5" /> 一時停止中
              </h3>
              <p className="text-sm text-slate-400 mb-5">
                ゲームは一時停止されています。
              </p>
              <div className="flex flex-col gap-3">
                <button
                  id="pause_resume_btn"
                  onClick={onTogglePause}
                  className="w-full py-2.5 minecraft-btn text-lg font-bold"
                >
                  ゲームに戻る
                </button>
                <button
                  id="pause_restart_btn"
                  onClick={() => {
                    if (confirm('最初からやり直しますか？現在の進捗は失われます。')) {
                      onRestartGame();
                    }
                  }}
                  className="w-full py-2 minecraft-btn text-base font-bold flex items-center justify-center gap-1 text-slate-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> 最初からやり直し
                </button>
                <button
                  id="pause_exit_btn"
                  onClick={() => {
                    if (confirm('メインメニューに戻りますか？現在の状態はセーブされます。')) {
                      onExitToMenu();
                    }
                  }}
                  className="w-full py-2 minecraft-btn text-base font-bold flex items-center justify-center gap-1 text-slate-400"
                >
                  <Home className="w-3.5 h-3.5" /> セーブしてメニューへ
                </button>
              </div>
            </div>
          )}

          {/* B. GAME OVER MODAL */}
          {stats.isGameOver && (
            <div id="game_over_overlay" className="minecraft-panel-dark p-8 w-full max-w-sm shadow-2xl pointer-events-auto text-center border-4 border-red-700">
              <div className="w-16 h-16 bg-red-900/30 border-2 border-red-500 flex items-center justify-center mx-auto mb-4">
                <Skull className="w-8 h-8 text-red-500 animate-bounce" />
              </div>
              <h3 className="text-4xl font-black text-red-500 mb-2 tracking-widest uppercase font-pixel minecraft-shadow">
                やられてしまった！
              </h3>
              <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                襲撃者の圧倒的な軍勢の前に、防衛線が突破されました。
              </p>
              
              <div className="bg-slate-950/80 p-4 border-2 border-slate-800 mb-6 flex flex-col gap-2 text-lg text-left">
                <div className="flex justify-between text-slate-400 border-b-2 border-slate-900 pb-1.5">
                  <span>最終到達ウェーブ:</span>
                  <span className="text-amber-300 font-bold">{stats.wave}</span>
                </div>
                <div className="flex justify-between text-slate-400 border-b-2 border-slate-900 pb-1.5">
                  <span>トータル撃破数:</span>
                  <span className="text-slate-200 font-bold">{stats.kills}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>最終ハイスコア:</span>
                  <span className="text-yellow-400 font-bold">{stats.score.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  id="gameover_restart_btn"
                  onClick={onRestartGame}
                  className="w-full py-3 minecraft-btn text-lg text-yellow-300 font-extrabold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> もう一度挑戦する
                </button>
                <button
                  id="gameover_exit_btn"
                  onClick={onExitToMenu}
                  className="w-full py-2.5 minecraft-btn text-base font-bold text-slate-300"
                >
                  メインメニューに戻る
                </button>
              </div>
            </div>
          )}

          {/* C. GAME CLEAR ENDING MODAL */}
          {stats.isGameClear && (
            <div id="game_clear_overlay" className="minecraft-panel p-8 w-full max-w-md shadow-2xl pointer-events-auto text-center max-h-[90vh] overflow-y-auto scrollbar-thin text-slate-800">
              <div className="w-16 h-16 rounded-none bg-amber-200 border-4 border-amber-500 flex items-center justify-center mx-auto mb-4 animate-bounce">
                <Award className="w-8 h-8 text-amber-600" />
              </div>
              <h3 className="text-4xl font-black text-amber-700 mb-2 tracking-widest uppercase font-pixel minecraft-shadow-amber">
                防衛成功！
              </h3>
              <p className="text-base text-slate-700 mb-6 leading-relaxed">
                村長！あなたの優れた指揮により、襲撃者の全ての軍勢を撃退しました。村人たちは平和な日々を取り戻すことができます。
              </p>

              <div className="bg-slate-100 p-4 border-4 border-slate-400 mb-6 flex flex-col gap-2.5 text-lg text-left">
                <div className="flex justify-between text-slate-600 border-b-2 border-slate-300 pb-1.5">
                  <span>難易度:</span>
                  <span className="text-sky-600 font-bold">
                    {stats.difficulty === 'easy' ? 'かんたん' : stats.difficulty === 'normal' ? 'ふつう' : stats.difficulty === 'hard' ? 'むずかしい' : 'ハードコア'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 border-b-2 border-slate-300 pb-1.5">
                  <span>防衛ウェーブ数:</span>
                  <span className="text-emerald-600 font-bold">30 / 30 クリア</span>
                </div>
                <div className="flex justify-between text-slate-600 border-b-2 border-slate-300 pb-1.5">
                  <span>総撃破数:</span>
                  <span className="text-slate-800 font-bold">{stats.kills}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>最終スコア:</span>
                  <span className="text-amber-600 font-bold text-xl">{stats.score.toLocaleString()}</span>
                </div>
              </div>

              <p className="text-sm text-slate-600 mb-6 bg-yellow-50 border-2 border-amber-300 p-3 leading-relaxed font-pixel">
                「エンディング：平和の朝」<br />
                夜明けの光が村を照らす。かつての脅威は去り、農民は元気に畑へ戻り、ゴーレムは優しく子供たちを見守っている。あなたは真の英雄として語り継がれるだろう。
              </p>

              <div className="flex flex-col gap-3">
                <button
                  id="clear_restart_btn"
                  onClick={onRestartGame}
                  className="w-full py-3 minecraft-btn text-lg text-yellow-300 font-extrabold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" /> もう一度別の難易度で遊ぶ
                </button>
                <button
                  id="clear_exit_btn"
                  onClick={onExitToMenu}
                  className="w-full py-2.5 minecraft-btn text-base font-bold text-slate-200"
                >
                  メインメニューに戻る
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. BOTTOM PANEL (TOWERS SHOP, SELECTED UNIT DETAIL & SKILLS) */}
      <div id="bottom_controls_panel" className="w-full minecraft-panel border-t-4 border-slate-400 p-3 flex flex-col md:flex-row justify-between items-stretch gap-3 pointer-events-auto shadow-2xl text-slate-800 font-pixel">
        
        {/* A. LEFT: SHOP ITEMS & DETAILED DESCRIPTION */}
        <div id="shop_and_details_section" className="flex-grow flex flex-col gap-2.5 min-w-[50%]">
          
          {/* Shop Title */}
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2">
              <span className="text-base uppercase tracking-widest text-slate-800 flex items-center gap-1 font-bold">
                <Shield className="w-4 h-4 text-slate-600" /> 村人防衛隊の雇用 (SHOP)
              </span>
              <button
                id="toggle_shop_visibility_btn"
                onClick={() => {
                  audio.playHit();
                  setIsShopVisible(!isShopVisible);
                }}
                className="text-xs bg-slate-300 hover:bg-slate-400 border-2 border-slate-500 px-2 py-0.5 text-slate-800 font-bold cursor-pointer pointer-events-auto shadow-inner"
                title={isShopVisible ? 'ユニット一覧を非表示にする' : 'ユニット一覧を表示する'}
              >
                {isShopVisible ? (
                  <>
                    <span>[非表示]</span>
                  </>
                ) : (
                  <>
                    <span className="text-emerald-700 font-bold">[表示する]</span>
                  </>
                )}
              </button>
            </div>
            {placingType && isShopVisible && (
              <span className="text-xs bg-emerald-100 border-2 border-emerald-600 text-emerald-800 px-2 py-0.5 animate-pulse font-bold">
                空き地をタップして配置！
              </span>
            )}
          </div>

          {/* Shop Buttons Grid */}
          {isShopVisible ? (
            <div id="shop_items_grid" className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {SHOP_ITEMS.map(item => {
                const isSelected = placingType === item.type;
                const canAfford = stats.emeralds >= item.cost;
                return (
                  <button
                    id={`shop_item_${item.type}`}
                    key={item.type}
                    onClick={() => {
                      audio.playHit();
                      if (isSelected) onSelectShopItem(null); // Deselect
                      else onSelectShopItem(item.type);
                    }}
                    disabled={!canAfford && !isSelected}
                    className={`relative p-2 flex flex-col items-center justify-between text-center cursor-pointer h-20 transition-all ${
                      isSelected
                        ? 'minecraft-slot-active text-yellow-100'
                        : 'minecraft-slot text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed'
                    }`}
                    title={item.desc}
                  >
                    <div className={`text-xs font-bold leading-tight truncate w-full ${isSelected ? 'text-yellow-200' : 'text-white'}`}>{item.name}</div>
                    
                    {/* Miniature icon */}
                    <div className="my-1 text-xl select-none leading-none">
                      {item.type === 'farmer' && <span>🌾</span>}
                      {item.type === 'archer' && <span>🏹</span>}
                      {item.type === 'swordsman' && <span>⚔️</span>}
                      {item.type === 'blacksmith' && <span>🔨</span>}
                      {item.type === 'cleric' && <span>✨</span>}
                      {item.type === 'golem' && <span>🤖</span>}
                    </div>

                    <div className={`text-xs font-bold flex items-center gap-0.5 ${
                      canAfford || isSelected ? 'text-emerald-300' : 'text-slate-450'
                    }`}>
                      <Gem className="w-2.5 h-2.5 fill-current" />
                      <span>{item.cost}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              id="shop_hidden_placeholder"
              onClick={() => {
                audio.playHit();
                setIsShopVisible(true);
              }}
              className="bg-slate-300/40 border-4 border-dashed border-slate-400 hover:bg-slate-300/60 p-3 flex items-center justify-center text-slate-700 hover:text-slate-900 cursor-pointer h-20 transition-all text-sm gap-2 select-none font-bold"
            >
              <span>[!] ユニット一覧は非表示です。タップして再表示</span>
            </div>
          )}
        </div>

        {/* B. MIDDLE: SELECTED UNIT DETAILED SUMMARY & ACTIONS */}
        <div id="unit_actions_section" className="w-full md:w-64 minecraft-tooltip p-3 flex flex-col justify-between">
          {selectedVillager ? (
            <div id="selected_unit_panel" className="flex flex-col h-full justify-between text-slate-100">
              {/* Unit Header */}
              <div className="flex justify-between items-start mb-1">
                <div>
                  <div className="text-base font-bold text-yellow-300 flex items-center gap-1 leading-none">
                    <span>{selectedVillager.type === 'farmer' ? '農民' : selectedVillager.type === 'archer' ? '弓兵' : selectedVillager.type === 'swordsman' ? '剣士' : selectedVillager.type === 'blacksmith' ? '鍛冶屋' : selectedVillager.type === 'cleric' ? '聖職者' : 'ゴーレム'}</span>
                    <span className="text-xs text-amber-400">Lv.{selectedVillager.level}</span>
                  </div>
                  <div className="text-xs text-purple-300 mt-1">
                    HP: {selectedVillager.hp}/{selectedVillager.maxHp}
                  </div>
                </div>
                <div className="text-xs text-slate-400 bg-black/40 px-1.5 py-0.5 border border-slate-700">
                  {selectedVillager.isSummoned ? '召喚' : '通常'}
                </div>
              </div>

              {/* Stats Mini Listing */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-xs text-slate-300 mb-2 border-t border-slate-800/80 pt-1.5 leading-none">
                {selectedVillager.type !== 'farmer' && (
                  <>
                    <div>攻撃力: <span className="text-yellow-200">{selectedVillager.atk}</span></div>
                    <div>攻撃速度: <span className="text-yellow-200">{(1000/selectedVillager.cooldown).toFixed(1)}/秒</span></div>
                    <div className="col-span-2">射程: <span className="text-yellow-200">{selectedVillager.range}px</span></div>
                  </>
                )}
                {selectedVillager.type === 'farmer' && (
                  <div className="col-span-2 text-emerald-300">
                    生産: +{10 + (selectedVillager.level - 1) * 8} / 6秒
                  </div>
                )}
              </div>

              {/* Upgrade / Sell Buttons */}
              <div className="flex gap-1.5 mt-auto">
                {selectedVillager.level < 5 && !selectedVillager.isSummoned ? (
                  <button
                    id="upgrade_unit_btn"
                    onClick={onUpgradeSelected}
                    disabled={stats.emeralds < getUpgradeCost(selectedVillager)}
                    className="flex-grow py-1 minecraft-btn text-xs font-bold text-slate-900"
                  >
                    <ArrowUp className="w-3.5 h-3.5 stroke-[3] inline mr-0.5" />
                    <span>強化 ({getUpgradeCost(selectedVillager)})</span>
                  </button>
                ) : (
                  <span className="flex-grow text-center text-xs text-amber-400 font-bold border-2 border-amber-600/30 bg-amber-950/20 py-1.5">
                    最大 Lv.5
                  </span>
                )}
                
                <button
                  id="sell_unit_btn"
                  onClick={onSellSelected}
                  className="px-2 py-1 minecraft-btn text-rose-300 hover:text-rose-100 flex items-center justify-center gap-1 cursor-pointer"
                  title={`売却: +${getSellRefund(selectedVillager)}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="text-xs font-bold">+{getSellRefund(selectedVillager)}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-300 py-3">
              <Shield className="w-6 h-6 mb-1 text-slate-500 animate-pulse" />
              <div className="text-xs font-bold text-slate-300">防衛ユニット未選択</div>
              <div className="text-[11px] mt-1 text-slate-400 leading-normal max-w-[180px]">
                配置済みの村人をタップして、強化や売却が行えます。
              </div>
            </div>
          )}
        </div>

        {/* C. RIGHT: TACTICAL ACTION SKILLS */}
        <div id="tactical_skills_section" className="w-full md:w-80 flex flex-col gap-2.5">
          <div className="flex justify-between items-center px-1">
            <span className="text-base uppercase tracking-widest text-slate-800 flex items-center gap-1 font-bold">
              <Zap className="w-4 h-4 text-yellow-650" /> 戦術魔法スキル (魔法枠)
            </span>
          </div>

          <div id="skills_grid" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            
            {/* Skill 1: Rally */}
            <button
              id="skill_rally_btn"
              onClick={onTriggerRallySkill}
              disabled={skillCooldowns.rally > 0}
              className={`relative p-2 flex flex-col items-center justify-between text-center transition-all h-20 overflow-hidden cursor-pointer ${
                skillActiveDurations.rally > 0
                  ? 'minecraft-slot-active text-yellow-200 animate-pulse'
                  : 'minecraft-slot text-white'
              }`}
            >
              <div className="text-xs font-bold leading-tight truncate">村人集合</div>
              <span className="text-xl my-0.5 select-none leading-none">📢</span>
              
              <div className="text-[10px] font-bold leading-none">
                {skillActiveDurations.rally > 0 ? (
                  <span className="text-yellow-400">継続:{Math.ceil(skillActiveDurations.rally)}s</span>
                ) : skillCooldowns.rally > 0 ? (
                  <span className="text-red-400">{Math.ceil(skillCooldowns.rally)}s</span>
                ) : (
                  <span className="text-slate-300 text-[9px]">攻速1.5 | 45s</span>
                )}
              </div>

              {/* Cooldown Mask Overlay */}
              {skillCooldowns.rally > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/70 transition-all pointer-events-none"
                  style={{ height: `${(skillCooldowns.rally / 45) * 100}%` }}
                />
              )}
            </button>

            {/* Skill 2: Summon Golem */}
            <button
              id="skill_golem_btn"
              onClick={onTriggerGolemSkill}
              disabled={skillCooldowns.golem > 0}
              className={`relative p-2 flex flex-col items-center justify-between text-center transition-all h-20 overflow-hidden cursor-pointer ${
                tempGolemActive
                  ? 'minecraft-slot-active text-yellow-200 animate-pulse'
                  : 'minecraft-slot text-white'
              }`}
            >
              <div className="text-xs font-bold leading-tight truncate">召喚</div>
              <span className="text-xl my-0.5 select-none leading-none">🤖</span>

              <div className="text-[10px] font-bold leading-none">
                {tempGolemActive ? (
                  <span className="text-yellow-300">召喚中</span>
                ) : skillCooldowns.golem > 0 ? (
                  <span className="text-red-400">{Math.ceil(skillCooldowns.golem)}s</span>
                ) : (
                  <span className="text-slate-300 text-[9px]">20s | 60s</span>
                )}
              </div>

              {/* Cooldown Mask Overlay */}
              {skillCooldowns.golem > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/70 transition-all pointer-events-none"
                  style={{ height: `${(skillCooldowns.golem / 60) * 100}%` }}
                />
              )}
            </button>

            {/* Skill 3: Heal */}
            <button
              id="skill_heal_btn"
              onClick={onTriggerHealSkill}
              disabled={skillCooldowns.heal > 0}
              className={`relative p-2 flex flex-col items-center justify-between text-center transition-all h-20 overflow-hidden cursor-pointer ${
                'minecraft-slot text-white'
              }`}
            >
              <div className="text-xs font-bold leading-tight truncate">全体回復</div>
              <span className="text-xl my-0.5 select-none leading-none">💖</span>

              <div className="text-[10px] font-bold leading-none">
                {skillCooldowns.heal > 0 ? (
                  <span className="text-red-400">{Math.ceil(skillCooldowns.heal)}s</span>
                ) : (
                  <span className="text-slate-300 text-[9px]">50% | 40s</span>
                )}
              </div>

              {/* Cooldown Mask Overlay */}
              {skillCooldowns.heal > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/70 transition-all pointer-events-none"
                  style={{ height: `${(skillCooldowns.heal / 40) * 100}%` }}
                />
              )}
            </button>

            {/* Skill 4: Emerald Rush */}
            <button
              id="skill_rush_btn"
              onClick={onTriggerRushSkill}
              disabled={skillCooldowns.rush > 0}
              className={`relative p-2 flex flex-col items-center justify-between text-center transition-all h-20 overflow-hidden cursor-pointer ${
                skillActiveDurations.rush > 0
                  ? 'minecraft-slot-active text-yellow-200 animate-pulse'
                  : 'minecraft-slot text-white'
              }`}
            >
              <div className="text-xs font-bold leading-tight truncate">ラッシュ</div>
              <span className="text-xl my-0.5 select-none leading-none">💰</span>

              <div className="text-[10px] font-bold leading-none">
                {skillActiveDurations.rush > 0 ? (
                  <span className="text-yellow-400">継続:{Math.ceil(skillActiveDurations.rush)}s</span>
                ) : skillCooldowns.rush > 0 ? (
                  <span className="text-red-400">{Math.ceil(skillCooldowns.rush)}s</span>
                ) : (
                  <span className="text-slate-300 text-[9px]">2倍 | 90s</span>
                )}
              </div>

              {/* Cooldown Mask Overlay */}
              {skillCooldowns.rush > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/70 transition-all pointer-events-none"
                  style={{ height: `${(skillCooldowns.rush / 90) * 100}%` }}
                />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Map display modal */}
      <MapDisplayModal
        isOpen={showMapModal}
        onClose={() => setShowMapModal(false)}
        currentWave={stats.wave}
        isInGame={true}
        currentStageIndex={stats.stageIndex}
      />
    </div>
  );
}
