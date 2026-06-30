import React, { useRef, useEffect, useState } from 'react';
import { MapData } from '../utils/maps';
import { Villager, Enemy, Projectile, Particle, VillagerType, StageTheme } from '../types';

interface GameCanvasProps {
  mapData: MapData;
  villagers: Villager[];
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  placingType: VillagerType | null;
  selectedVillager: Villager | null;
  mouseGrid: { x: number; y: number } | null;
  showRanges: boolean;
  onTileClick: (gridX: number, gridY: number) => void;
  onTileHover: (gridX: number, gridY: number) => void;
  tempGolemActive: boolean; // Is the temporary summon golem skill active?
}

const CELL_SIZE = 50;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;

export default function GameCanvas({
  mapData,
  villagers,
  enemies,
  projectiles,
  particles,
  placingType,
  selectedVillager,
  mouseGrid,
  showRanges,
  onTileClick,
  onTileHover,
  tempGolemActive
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  // States & refs for dragging/panning the map
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const dragScrollLeft = useRef(0);
  const dragScrollTop = useRef(0);
  const hasMoved = useRef(false);

  // Mouse drag handlers for panning
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!viewportRef.current) return;
    setIsDragging(true);
    dragStartX.current = e.pageX - viewportRef.current.offsetLeft;
    dragStartY.current = e.pageY - viewportRef.current.offsetTop;
    dragScrollLeft.current = viewportRef.current.scrollLeft;
    dragScrollTop.current = viewportRef.current.scrollTop;
    hasMoved.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // 1. If dragging, pan the map viewport scroll
    if (isDragging && viewportRef.current) {
      e.preventDefault();
      const x = e.pageX - viewportRef.current.offsetLeft;
      const y = e.pageY - viewportRef.current.offsetTop;
      const walkX = (x - dragStartX.current) * 1.5;
      const walkY = (y - dragStartY.current) * 1.5;
      
      if (Math.abs(walkX) > 5 || Math.abs(walkY) > 5) {
        hasMoved.current = true;
      }
      
      viewportRef.current.scrollLeft = dragScrollLeft.current - walkX;
      viewportRef.current.scrollTop = dragScrollTop.current - walkY;
      return;
    }

    // 2. Otherwise update hover grid position
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const moveX = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const moveY = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;

    const gridX = Math.floor(moveX / CELL_SIZE);
    const gridY = Math.floor(moveY / CELL_SIZE);

    if (gridX >= 0 && gridX < 16 && gridY >= 0 && gridY < 10) {
      onTileHover(gridX, gridY);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  // Touch handlers for mobile pan/swipe scroll support
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!viewportRef.current || e.touches.length === 0) return;
    setIsDragging(true);
    const touch = e.touches[0];
    dragStartX.current = touch.pageX - viewportRef.current.offsetLeft;
    dragStartY.current = touch.pageY - viewportRef.current.offsetTop;
    dragScrollLeft.current = viewportRef.current.scrollLeft;
    dragScrollTop.current = viewportRef.current.scrollTop;
    hasMoved.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDragging && viewportRef.current && e.touches.length > 0) {
      const touch = e.touches[0];
      const x = touch.pageX - viewportRef.current.offsetLeft;
      const y = touch.pageY - viewportRef.current.offsetTop;
      const walkX = (x - dragStartX.current) * 1.5;
      const walkY = (y - dragStartY.current) * 1.5;
      
      if (Math.abs(walkX) > 5 || Math.abs(walkY) > 5) {
        hasMoved.current = true;
      }
      
      viewportRef.current.scrollLeft = dragScrollLeft.current - walkX;
      viewportRef.current.scrollTop = dragScrollTop.current - walkY;
    }
  };

  // Mouse coordinate mapping
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // If the map was dragged, skip clicking to avoid accidental placement
    if (hasMoved.current) {
      hasMoved.current = false;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const clickY = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;

    const gridX = Math.floor(clickX / CELL_SIZE);
    const gridY = Math.floor(clickY / CELL_SIZE);

    if (gridX >= 0 && gridX < 16 && gridY >= 0 && gridY < 10) {
      onTileClick(gridX, gridY);
    }
  };

  // Main Draw Hook
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear and reset
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 1. Draw Base Terrain Tiles
    const drawGridTerrain = () => {
      ctx.fillStyle = mapData.colors.bg;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw faint grid lines
      ctx.strokeStyle = mapData.colors.gridLine;
      ctx.lineWidth = 1;
      for (let col = 0; col <= 16; col++) {
        ctx.beginPath();
        ctx.moveTo(col * CELL_SIZE, 0);
        ctx.lineTo(col * CELL_SIZE, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let row = 0; row <= 10; row++) {
        ctx.beginPath();
        ctx.moveTo(0, row * CELL_SIZE);
        ctx.lineTo(CANVAS_WIDTH, row * CELL_SIZE);
        ctx.stroke();
      }

      // Draw obstacles (e.g. trees, rocks, ice, etc.)
      mapData.obstacles.forEach(obs => {
        const ox = obs.x * CELL_SIZE;
        const oy = obs.y * CELL_SIZE;

        ctx.save();
        ctx.translate(ox + CELL_SIZE / 2, oy + CELL_SIZE / 2);

        // Custom drawn obstacles
        if (obs.type === 'tree') {
          // Trunk
          ctx.fillStyle = '#5d4037';
          ctx.fillRect(-4, 6, 8, 12);
          // Foliage
          ctx.fillStyle = '#2e7d32';
          ctx.beginPath();
          ctx.arc(0, -2, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1b5e20';
          ctx.beginPath();
          ctx.arc(6, -6, 10, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.type === 'rock') {
          // Boulder
          ctx.fillStyle = '#78909c';
          ctx.beginPath();
          ctx.moveTo(-16, 12);
          ctx.lineTo(-12, -8);
          ctx.lineTo(8, -14);
          ctx.lineTo(16, 12);
          ctx.closePath();
          ctx.fill();
          // Highlight
          ctx.fillStyle = '#b0bec5';
          ctx.beginPath();
          ctx.moveTo(-10, -5);
          ctx.lineTo(4, -10);
          ctx.lineTo(0, 5);
          ctx.closePath();
          ctx.fill();
        } else if (obs.type === 'ice') {
          ctx.fillStyle = '#90caf9';
          ctx.strokeStyle = '#e3f2fd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(15, 12);
          ctx.lineTo(-15, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (obs.type === 'cactus') {
          ctx.fillStyle = '#2e7d32';
          ctx.fillRect(-6, -14, 12, 28);
          ctx.fillRect(-14, -6, 8, 6);
          ctx.fillRect(6, 2, 8, 6);
          // Spikes
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-8, -10, 2, 2);
          ctx.fillRect(8, -2, 2, 2);
          ctx.fillRect(0, 6, 2, 2);
        } else if (obs.type === 'lava') {
          // Lava pool
          ctx.fillStyle = '#ff3d00';
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffea00';
          ctx.beginPath();
          ctx.arc(-4, -2, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (obs.type === 'quartz' || obs.type === 'glowstone') {
          ctx.fillStyle = obs.type === 'quartz' ? '#cfd8dc' : '#ffb300';
          ctx.shadowColor = obs.type === 'quartz' ? '#eceff1' : '#ffea00';
          ctx.shadowBlur = 8;
          ctx.fillRect(-12, -12, 24, 24);
          ctx.shadowBlur = 0;
        } else if (obs.type === 'obsidian' || obs.type === 'chorus') {
          ctx.fillStyle = obs.type === 'obsidian' ? '#120024' : '#7b1fa2';
          ctx.fillRect(-12, -15, 24, 30);
          ctx.fillStyle = '#ab47bc';
          ctx.fillRect(-6, -10, 4, 20);
        }

        ctx.restore();
      });
    };

    // 2. Draw Wide Dirt/Ice/Nether Brick Road
    const drawPath = () => {
      ctx.strokeStyle = mapData.colors.pathBorder;
      ctx.lineWidth = CELL_SIZE + 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Draw path outline/border
      ctx.beginPath();
      mapData.waypoints.forEach((wp, idx) => {
        if (idx === 0) ctx.moveTo(wp[0], wp[1]);
        else ctx.lineTo(wp[0], wp[1]);
      });
      ctx.stroke();

      // Draw main road track
      ctx.strokeStyle = mapData.colors.path;
      ctx.lineWidth = CELL_SIZE - 2;
      ctx.beginPath();
      mapData.waypoints.forEach((wp, idx) => {
        if (idx === 0) ctx.moveTo(wp[0], wp[1]);
        else ctx.lineTo(wp[0], wp[1]);
      });
      ctx.stroke();

      // Start/End special portal drawings
      // Start Cave / Portal
      const startWp = mapData.waypoints[0];
      const endWp = mapData.waypoints[mapData.waypoints.length - 1];

      // Spawn Portal
      ctx.save();
      ctx.translate(startWp[0], startWp[1]);
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#1e1b18'; // dark stone arch
      ctx.beginPath();
      ctx.arc(0, 0, 24, Math.PI, 0);
      ctx.fill();
      // Glowing purple vortex
      const portalGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
      portalGlow.addColorStop(0, '#ea80fc');
      portalGlow.addColorStop(0.5, '#aa00ff');
      portalGlow.addColorStop(1, '#000000');
      ctx.fillStyle = portalGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Goal Village House
      ctx.save();
      ctx.translate(endWp[0], endWp[1]);
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 8;
      // Roof
      ctx.fillStyle = '#b71c1c';
      ctx.beginPath();
      ctx.moveTo(-24, 10);
      ctx.lineTo(0, -18);
      ctx.lineTo(24, 10);
      ctx.closePath();
      ctx.fill();
      // Walls
      ctx.fillStyle = '#d7ccc8';
      ctx.fillRect(-18, 10, 36, 16);
      // Door
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(-6, 16, 12, 10);
      // Glowing yellow window
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(8, 14, 6, 6);
      ctx.restore();
    };

    // 3. Draw Previews & Ranges (Placement Helpers)
    const drawPlacementPreview = () => {
      if (!mouseGrid) return;

      const px = mouseGrid.x * CELL_SIZE;
      const py = mouseGrid.y * CELL_SIZE;

      // Determine placement validity
      const isPathCell = mapData.pathCells.some(c => c.x === mouseGrid.x && c.y === mouseGrid.y);
      const isObstacleCell = mapData.obstacles.some(c => c.x === mouseGrid.x && c.y === mouseGrid.y);
      const isOccupied = villagers.some(v => v.gridX === mouseGrid.x && v.gridY === mouseGrid.y);

      let isValid = false;

      // Villager types requiring path vs non-path:
      // Melee (Swordsman, Golem) placed ON path
      // Support/Ranged (Farmer, Archer, Blacksmith, Cleric) placed OFF path
      if (placingType) {
        const isMelee = placingType === 'swordsman' || placingType === 'golem';
        if (isMelee) {
          isValid = isPathCell && !isObstacleCell && !isOccupied;
        } else {
          isValid = !isPathCell && !isObstacleCell && !isOccupied;
        }
      } else if (tempGolemActive) {
        // Golem summon skill goes ON path
        isValid = isPathCell && !isObstacleCell && !isOccupied;
      }

      // Draw highlighting border box
      ctx.lineWidth = 2;
      ctx.strokeStyle = isValid ? 'rgba(76, 175, 80, 0.8)' : 'rgba(244, 67, 54, 0.8)';
      ctx.fillStyle = isValid ? 'rgba(76, 175, 80, 0.15)' : 'rgba(244, 67, 54, 0.15)';
      ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
      ctx.strokeRect(px, py, CELL_SIZE, CELL_SIZE);

      // Draw range indicator
      if (placingType || tempGolemActive) {
        let range = 100; // default
        if (placingType === 'archer') range = 160;
        if (placingType === 'cleric') range = 120;
        if (placingType === 'blacksmith') range = 90;
        if (placingType === 'farmer') range = 0; // Farmers don't have range
        if (placingType === 'swordsman') range = 45;
        if (placingType === 'golem' || tempGolemActive) range = 60;

        if (range > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, range, 0, Math.PI * 2);
          ctx.fillStyle = isValid ? 'rgba(76, 175, 80, 0.08)' : 'rgba(244, 67, 54, 0.08)';
          ctx.fill();
          ctx.strokeStyle = isValid ? 'rgba(76, 175, 80, 0.3)' : 'rgba(244, 67, 54, 0.3)';
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          ctx.restore();
        }
      }
    };

    // Draw selection ranges
    const drawSelectedRanges = () => {
      if (selectedVillager) {
        const vx = selectedVillager.x;
        const vy = selectedVillager.y;
        
        ctx.save();
        ctx.beginPath();
        ctx.arc(vx, vy, selectedVillager.range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 235, 59, 0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 235, 59, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.restore();
      } else if (showRanges) {
        // Draw small faint outlines for all ranges if enabled in options
        villagers.forEach(v => {
          if (v.range > 0) {
            ctx.beginPath();
            ctx.arc(v.x, v.y, v.range, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.06)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        });
      }
    };

    // 4. Draw Active Villagers
    const drawVillagers = () => {
      villagers.forEach(v => {
        ctx.save();
        
        // Bobbing walks / attack animations
        const bob = Math.sin(v.stateTimer * 0.2) * 2;
        ctx.translate(v.x, v.y + bob);

        // Highlight selected villager with pulsing ring underneath
        if (selectedVillager && selectedVillager.id === v.id) {
          ctx.strokeStyle = '#ffeb3b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 10, 16, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Draw support/buff aura if buffed by blacksmith
        if (v.buffAtkBonus > 0) {
          ctx.strokeStyle = 'rgba(255, 112, 67, 0.4)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 12, 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Draw character models
        switch (v.type) {
          case 'farmer':
            // Straw Hat
            ctx.fillStyle = '#ffd54f';
            ctx.beginPath();
            ctx.arc(0, -6, 12, Math.PI, 0);
            ctx.fill();
            // Hat Brim
            ctx.fillRect(-15, -6, 30, 2);
            // Skin
            ctx.fillStyle = '#ffcc80';
            ctx.fillRect(-6, -4, 12, 10);
            // Overalls
            ctx.fillStyle = '#3f51b5';
            ctx.fillRect(-8, 6, 16, 10);
            // Green leaf in mouth
            ctx.fillStyle = '#4caf50';
            ctx.fillRect(2, 0, 4, 2);
            break;

          case 'archer':
            // Hood
            ctx.fillStyle = '#2e7d32';
            ctx.beginPath();
            ctx.arc(0, -6, 10, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(-10, -6, 20, 14);
            // Face
            ctx.fillStyle = '#ffcc80';
            ctx.fillRect(-6, -4, 12, 8);
            // Eyes
            ctx.fillStyle = '#3e2723';
            ctx.fillRect(-4, -2, 2, 2);
            ctx.fillRect(2, -2, 2, 2);
            // Brown Bow
            ctx.strokeStyle = '#8d6e63';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(6, 4, 10, -Math.PI / 2, Math.PI / 2);
            ctx.stroke();
            break;

          case 'swordsman':
            // Steel Helmet
            ctx.fillStyle = '#90a4ae';
            ctx.beginPath();
            ctx.arc(0, -8, 10, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(-10, -8, 20, 8);
            ctx.fillStyle = '#cfd8dc';
            ctx.fillRect(-2, -14, 4, 6); // plume
            // Chestplate
            ctx.fillStyle = '#78909c';
            ctx.fillRect(-9, 0, 18, 16);
            // Blue Tabard trim
            ctx.fillStyle = '#1e88e5';
            ctx.fillRect(-3, 0, 6, 16);
            // Iron Sword
            ctx.save();
            ctx.translate(-10, 2);
            ctx.rotate(-Math.PI / 4 + (v.state === 'attacking' ? -0.5 : 0));
            ctx.fillStyle = '#cfd8dc';
            ctx.fillRect(-2, -18, 4, 18); // blade
            ctx.fillStyle = '#8d6e63';
            ctx.fillRect(-5, 0, 10, 2); // guard
            ctx.restore();
            break;

          case 'blacksmith':
            // Apron
            ctx.fillStyle = '#5d4037';
            ctx.fillRect(-9, -2, 18, 18);
            // T-shirt
            ctx.fillStyle = '#eceff1';
            ctx.fillRect(-8, -8, 16, 6);
            // Beard (orange-brown)
            ctx.fillStyle = '#ff7043';
            ctx.fillRect(-6, -4, 12, 10);
            // Face
            ctx.fillStyle = '#ffcc80';
            ctx.fillRect(-5, -8, 10, 6);
            // Hammer
            ctx.save();
            ctx.translate(10, 2);
            ctx.fillStyle = '#37474f';
            ctx.fillRect(-4, -6, 10, 6); // head
            ctx.fillStyle = '#8d6e63';
            ctx.fillRect(-1, 0, 2, 8); // handle
            ctx.restore();
            break;

          case 'cleric':
            // White Robes
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-10, -8, 20, 24);
            // Red Stole/Trim
            ctx.fillStyle = '#d32f2f';
            ctx.fillRect(-4, -8, 8, 24);
            ctx.fillRect(-10, -8, 20, 4);
            // Face
            ctx.fillStyle = '#ffcc80';
            ctx.fillRect(-5, -6, 10, 8);
            // Golden Halo
            ctx.strokeStyle = 'rgba(255, 235, 59, 0.6)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, -10, 8, 0, Math.PI * 2);
            ctx.stroke();
            // Priest Cross Staff
            ctx.fillStyle = '#ffb300';
            ctx.fillRect(8, -12, 3, 26);
            ctx.fillRect(5, -6, 9, 3);
            break;

          case 'golem':
            // Heavy metallic blocky golem
            // Head
            ctx.fillStyle = '#b0bec5';
            ctx.fillRect(-7, -22, 14, 12);
            ctx.fillStyle = '#ef5350'; // glowing red eyes
            ctx.fillRect(-4, -18, 2, 2);
            ctx.fillRect(2, -18, 2, 2);
            // Nose block
            ctx.fillStyle = '#90a4ae';
            ctx.fillRect(-2, -16, 4, 6);
            // Massive shoulders
            ctx.fillStyle = '#78909c';
            ctx.fillRect(-18, -10, 36, 16);
            // Lower torso
            ctx.fillStyle = '#90a4ae';
            ctx.fillRect(-12, 6, 24, 12);
            // Vines wrapping body
            ctx.fillStyle = '#4caf50';
            ctx.fillRect(-10, -4, 4, 14);
            ctx.fillRect(4, 2, 3, 10);
            // Arms
            ctx.fillStyle = '#546e7a';
            ctx.fillRect(-22, -6, 5, 26); // Left
            ctx.fillRect(17, -6, 5, 26);  // Right
            break;
        }

        // Draw level indicator (stars or Lv tag)
        if (v.level > 1) {
          ctx.fillStyle = '#ffd54f';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`★${v.level}`, 0, -25);
        }

        // Draw stun overlay
        if (v.state === 'stunned' || v.stunTimer > 0) {
          // Yellow dizzy stars spinning
          const spinAngle = (Date.now() / 150) % (Math.PI * 2);
          ctx.fillStyle = '#ffeb3b';
          for (let i = 0; i < 3; i++) {
            const starX = Math.cos(spinAngle + (i * Math.PI * 2) / 3) * 12;
            const starY = -28 + Math.sin(spinAngle + (i * Math.PI * 2) / 3) * 4;
            ctx.beginPath();
            ctx.arc(starX, starY, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
          // Glowing ice/electric stun overlay
          ctx.fillStyle = 'rgba(224, 242, 241, 0.3)';
          ctx.strokeStyle = '#26a69a';
          ctx.lineWidth = 1;
          ctx.strokeRect(-12, -15, 24, 30);
          ctx.fillRect(-12, -15, 24, 30);
        }

        // Draw health bar if damaged
        if (v.hp < v.maxHp) {
          const hpBarW = 24;
          const hpBarH = 3;
          const pct = Math.max(0, v.hp / v.maxHp);
          
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(-hpBarW / 2, 18, hpBarW, hpBarH);
          ctx.fillStyle = pct > 0.5 ? '#4caf50' : pct > 0.2 ? '#ff9800' : '#f44336';
          ctx.fillRect(-hpBarW / 2, 18, hpBarW * pct, hpBarH);
        }

        ctx.restore();
      });
    };

    // 5. Draw Active Enemies
    const drawEnemies = () => {
      enemies.forEach(e => {
        ctx.save();
        
        // Face movement direction
        let flip = 1;
        // Determine moving direction from current and next position
        const wpIndex = e.pathIndex;
        if (wpIndex < mapData.waypoints.length) {
          const nextWp = mapData.waypoints[wpIndex];
          if (nextWp[0] < e.x) {
            flip = -1; // Face left
          }
        }

        ctx.translate(e.x, e.y + e.spriteBob);
        ctx.scale(flip, 1);

        // Slow effect visual tint (frozen boots/ice)
        const isSlowed = e.speed < e.originalSpeed;
        if (isSlowed) {
          ctx.fillStyle = 'rgba(3, 169, 244, 0.2)';
          ctx.strokeStyle = '#0288d1';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 4, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Draw model
        switch (e.type) {
          case 'pillager':
            // Grey skin
            ctx.fillStyle = '#9e9e9e';
            ctx.fillRect(-5, -12, 10, 10); // head
            // Brow line (frowning)
            ctx.fillStyle = '#424242';
            ctx.fillRect(-4, -10, 8, 2);
            // Dark Brown/Grey tunic
            ctx.fillStyle = '#4e342e';
            ctx.fillRect(-7, -2, 14, 14);
            // Crossbow
            ctx.fillStyle = '#5d4037';
            ctx.fillRect(4, 2, 12, 3); // stock
            ctx.fillStyle = '#78909c';
            ctx.fillRect(10, -2, 2, 11); // bow
            break;

          case 'vindicator':
            // Grey skin
            ctx.fillStyle = '#9e9e9e';
            ctx.fillRect(-5, -12, 10, 10);
            // Dark blue tunic
            ctx.fillStyle = '#1a237e';
            ctx.fillRect(-7, -2, 14, 15);
            // Iron Axe
            ctx.save();
            ctx.translate(6, 0);
            ctx.rotate(Math.PI / 4 + Math.sin(Date.now() / 100) * 0.4);
            ctx.fillStyle = '#8d6e63';
            ctx.fillRect(-1, -12, 2, 18); // handle
            ctx.fillStyle = '#cfd8dc';
            ctx.fillRect(1, -12, 6, 6);  // blade
            ctx.restore();
            break;

          case 'evoker':
            // Grey skin
            ctx.fillStyle = '#9e9e9e';
            ctx.fillRect(-5, -12, 10, 10);
            // Black robes
            ctx.fillStyle = '#212121';
            ctx.fillRect(-7, -2, 14, 16);
            // Golden stole borders
            ctx.fillStyle = '#ffb300';
            ctx.fillRect(-7, -2, 2, 16);
            ctx.fillRect(5, -2, 2, 16);
            // Glowing purple spell hands if casting/stunning
            if (e.stunCooldownTimer < 1000) {
              ctx.fillStyle = '#ea80fc';
              ctx.beginPath();
              ctx.arc(8, -4, 3, 0, Math.PI * 2);
              ctx.arc(-8, -4, 3, 0, Math.PI * 2);
              ctx.fill();
            }
            break;

          case 'ravager':
            // Massive charging beast
            ctx.save();
            ctx.scale(1.4, 1.4); // Scale up boss model
            // Body (brownish grey)
            ctx.fillStyle = '#455a64';
            ctx.fillRect(-16, -10, 32, 20);
            // Legs
            ctx.fillStyle = '#37474f';
            ctx.fillRect(-12, 10, 6, 8);
            ctx.fillRect(6, 10, 6, 8);
            // Head (very blocky armor)
            ctx.fillStyle = '#546e7a';
            ctx.fillRect(10, -18, 14, 14);
            // Horns
            ctx.fillStyle = '#b0bec5';
            ctx.beginPath();
            ctx.moveTo(14, -18);
            ctx.lineTo(22, -26);
            ctx.lineTo(16, -18);
            ctx.closePath();
            ctx.fill();
            // Red eyes
            ctx.fillStyle = '#ef5350';
            ctx.fillRect(18, -14, 3, 2);
            // Steel collar/harness
            ctx.fillStyle = '#37474f';
            ctx.fillRect(-4, -12, 12, 24);
            ctx.restore();
            break;
        }

        ctx.restore(); // Undo scale flipping/translation

        // Draw Health Bar Above (Normal or Boss thickness)
        const isBoss = e.type === 'ravager';
        const barW = isBoss ? 48 : 22;
        const barH = isBoss ? 5 : 3;
        const barY = isBoss ? -28 : -18;
        const pct = Math.max(0, e.hp / e.maxHp);

        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(e.x - barW / 2, e.y + barY, barW, barH);
        ctx.fillStyle = isBoss ? '#e53935' : pct > 0.4 ? '#4caf50' : '#ff9800';
        ctx.fillRect(e.x - barW / 2, e.y + barY, barW * pct, barH);

        // Draw boss label
        if (isBoss) {
          ctx.fillStyle = '#ef5350';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('BOSS', e.x, e.y + barY - 4);
        }
      });
    };

    // 6. Draw Projectiles
    const drawProjectiles = () => {
      projectiles.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);

        if (p.type === 'arrow') {
          // Compute rotation angle
          const angle = Math.atan2(p.targetY - p.y, p.targetX - p.x);
          ctx.rotate(angle);
          
          // Arrow shape
          ctx.strokeStyle = '#8d6e63';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();

          // Arrow tip
          ctx.fillStyle = '#cfd8dc';
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(4, -3);
          ctx.lineTo(4, 3);
          ctx.closePath();
          ctx.fill();

          // Arrow feathers
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-8, -2, 2, 4);
        } else if (p.type === 'fang') {
          // Evoker fang snap (snap animation handles mostly by particles, but draw projectile as purple plasma skull)
          ctx.fillStyle = '#ea80fc';
          ctx.shadowColor = '#d500f9';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'heal_beam') {
          // Golden healing ray
          ctx.strokeStyle = '#ffeb3b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(p.targetX - p.x, p.targetY - p.y);
          ctx.stroke();
        } else if (p.type === 'slash') {
          // White slash wave
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 12, -Math.PI / 3, Math.PI / 3);
          ctx.stroke();
        }

        ctx.restore();
      });
    };

    // 7. Draw Floating Particles (Damage numbers, sparkles, cross, spell FX)
    const drawParticles = () => {
      particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);

        if (p.type === 'text') {
          ctx.fillStyle = p.color;
          ctx.font = `bold ${p.fontSize || 12}px monospace`;
          ctx.textAlign = 'center';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 2.5;
          ctx.strokeText(p.text || '', 0, 0);
          ctx.fillText(p.text || '', 0, 0);
        } else if (p.type === 'sparkle') {
          // Draw star / diamond sparkle
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size / 2, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size / 2, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.type === 'heal') {
          // Green cross for healer
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 6, p.size, p.size / 3);
          ctx.fillRect(-p.size / 6, -p.size / 2, p.size / 3, p.size);
        } else if (p.type === 'fang_strike') {
          // Draw snapped snapping jaws (Evoker spell snap)
          ctx.strokeStyle = '#cfd8dc';
          ctx.lineWidth = 3.5;
          const openPct = p.life / p.maxLife; // snaps shut as life goes down
          const jawGap = 15 * openPct;
          
          ctx.beginPath();
          // Upper jaw
          ctx.moveTo(-12, -jawGap);
          ctx.lineTo(0, -2 - jawGap);
          ctx.lineTo(12, -jawGap);
          // Lower jaw
          ctx.moveTo(-12, jawGap);
          ctx.lineTo(0, 2 + jawGap);
          ctx.lineTo(12, jawGap);
          ctx.stroke();

          // Purple energy aura
          ctx.fillStyle = 'rgba(170, 0, 255, 0.15)';
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'bubble') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'stun') {
          // Dizzy rings
          ctx.strokeStyle = '#ffd54f';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, 8, 3, Math.PI / 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      });
      ctx.globalAlpha = 1.0;
    };

    // EXECUTE ALL RENDER PHASES
    drawGridTerrain();
    drawPath();
    drawSelectedRanges();
    drawVillagers();
    drawEnemies();
    drawProjectiles();
    drawParticles();

    // Draw preview always on top of board
    drawPlacementPreview();

  }, [mapData, villagers, enemies, projectiles, particles, placingType, selectedVillager, mouseGrid, showRanges, tempGolemActive]);

  return (
    <div
      ref={viewportRef}
      id="canvas_viewport"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseUp}
      className={`relative w-full overflow-auto bg-slate-950 rounded-xl border-4 border-slate-800 shadow-2xl scrollbar-thin select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{ maxHeight: 'calc(100vh - 280px)' }}
    >
      <div className="flex items-center justify-center min-w-[800px] h-[500px]">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={handleCanvasClick}
          className="w-[800px] h-[500px] cursor-crosshair block shrink-0"
        />
      </div>
    </div>
  );
}
