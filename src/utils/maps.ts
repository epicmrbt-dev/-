import { StageTheme } from '../types';

export interface MapData {
  theme: StageTheme;
  name: string;
  jpName: string;
  colors: {
    bg: string;
    path: string;
    pathBorder: string;
    accent: string;
    gridLine: string;
  };
  waypoints: [number, number][]; // in pixel coordinates
  pathCells: { x: number; y: number }[]; // grid cells occupied by path
  obstacles: { x: number; y: number; type: string }[]; // grid cells with permanent obstacles
}

// Convert cell coords to pixels at cell center (grid size 50x50)
const CELL_SIZE = 50;
const toPixel = (col: number, row: number): [number, number] => {
  return [col * CELL_SIZE + CELL_SIZE / 2, row * CELL_SIZE + CELL_SIZE / 2];
};

// Generate list of grid cells along the path between waypoints (only straight lines horizontal/vertical)
const generatePathCells = (waypoints: [number, number][]): { x: number; y: number }[] => {
  const cells: { x: number; y: number }[] = [];
  
  for (let i = 0; i < waypoints.length - 1; i++) {
    const startCellX = Math.floor(waypoints[i][0] / CELL_SIZE);
    const startCellY = Math.floor(waypoints[i][1] / CELL_SIZE);
    const endCellX = Math.floor(waypoints[i+1][0] / CELL_SIZE);
    const endCellY = Math.floor(waypoints[i+1][1] / CELL_SIZE);
    
    const minX = Math.min(startCellX, endCellX);
    const maxX = Math.max(startCellX, endCellX);
    const minY = Math.min(startCellY, endCellY);
    const maxY = Math.max(startCellY, endCellY);
    
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        if (!cells.some(c => c.x === x && c.y === y)) {
          cells.push({ x, y });
        }
      }
    }
  }
  return cells;
};

export const STAGES: MapData[] = [
  {
    theme: 'grassland',
    name: 'Grassland',
    jpName: '平原の村',
    colors: {
      bg: '#1e3a1e',         // Dark forest green
      path: '#b38f59',       // Dust dirt path
      pathBorder: '#8c6b3e',
      accent: '#2d5a27',     // Lush green highlight
      gridLine: 'rgba(255,255,255,0.03)'
    },
    waypoints: [
      toPixel(0, 4),
      toPixel(4, 4),
      toPixel(4, 1),
      toPixel(10, 1),
      toPixel(10, 7),
      toPixel(15, 7)
    ],
    pathCells: [], // Generated below
    obstacles: [
      { x: 1, y: 1, type: 'tree' },
      { x: 2, y: 2, type: 'rock' },
      { x: 7, y: 4, type: 'tree' },
      { x: 8, y: 5, type: 'rock' },
      { x: 13, y: 2, type: 'tree' },
      { x: 14, y: 3, type: 'rock' },
    ]
  },
  {
    theme: 'forest',
    name: 'Forest',
    jpName: '深い森の防衛線',
    colors: {
      bg: '#0f2a1d',         // Very dark moss green
      path: '#6d4c41',       // Reddish dirt path
      pathBorder: '#4e342e',
      accent: '#1b5e20',
      gridLine: 'rgba(255,255,255,0.03)'
    },
    waypoints: [
      toPixel(6, 0),
      toPixel(6, 3),
      toPixel(2, 3),
      toPixel(2, 8),
      toPixel(13, 8),
      toPixel(13, 5),
      toPixel(15, 5)
    ],
    pathCells: [],
    obstacles: [
      { x: 4, y: 1, type: 'tree' },
      { x: 8, y: 2, type: 'tree' },
      { x: 4, y: 5, type: 'rock' },
      { x: 9, y: 6, type: 'tree' },
      { x: 11, y: 3, type: 'tree' },
      { x: 15, y: 8, type: 'rock' }
    ]
  },
  {
    theme: 'snow',
    name: 'Snow',
    jpName: '極寒の氷原',
    colors: {
      bg: '#2c3e50',         // Cold slate blue
      path: '#ecf0f1',       // Ice path
      pathBorder: '#bdc3c7',
      accent: '#3498db',     // Bright ice blue
      gridLine: 'rgba(255,255,255,0.04)'
    },
    waypoints: [
      toPixel(0, 8),
      toPixel(5, 8),
      toPixel(5, 2),
      toPixel(10, 2),
      toPixel(10, 6),
      toPixel(15, 6)
    ],
    pathCells: [],
    obstacles: [
      { x: 1, y: 3, type: 'ice' },
      { x: 3, y: 5, type: 'ice' },
      { x: 7, y: 5, type: 'rock' },
      { x: 8, y: 1, type: 'ice' },
      { x: 12, y: 3, type: 'ice' },
      { x: 14, y: 8, type: 'tree' }
    ]
  },
  {
    theme: 'desert',
    name: 'Desert',
    jpName: '砂漠の遺跡',
    colors: {
      bg: '#3e2723',         // Rich reddish brown
      path: '#ffd54f',       // Bright sand path
      pathBorder: '#ffb300',
      accent: '#ff8f00',
      gridLine: 'rgba(255,255,255,0.03)'
    },
    waypoints: [
      toPixel(0, 2),
      toPixel(13, 2),
      toPixel(13, 8),
      toPixel(3, 8),
      toPixel(3, 5),
      toPixel(15, 5)
    ],
    pathCells: [],
    obstacles: [
      { x: 5, y: 4, type: 'cactus' },
      { x: 8, y: 6, type: 'cactus' },
      { x: 1, y: 6, type: 'ruins' },
      { x: 11, y: 0, type: 'ruins' },
      { x: 15, y: 3, type: 'cactus' },
      { x: 7, y: 0, type: 'ruins' }
    ]
  },
  {
    theme: 'nether',
    name: 'Nether',
    jpName: '地獄の砦',
    colors: {
      bg: '#2d080a',         // Hell crimson red
      path: '#000000',       // Nether brick path
      pathBorder: '#ff3d00', // Lava border glow
      accent: '#d50000',
      gridLine: 'rgba(255,255,255,0.05)'
    },
    waypoints: [
      toPixel(0, 1),
      toPixel(4, 1),
      toPixel(4, 8),
      toPixel(8, 8),
      toPixel(8, 1),
      toPixel(12, 1),
      toPixel(12, 8),
      toPixel(15, 8)
    ],
    pathCells: [],
    obstacles: [
      { x: 2, y: 4, type: 'lava' },
      { x: 6, y: 3, type: 'lava' },
      { x: 10, y: 5, type: 'glowstone' },
      { x: 14, y: 2, type: 'quartz' },
      { x: 1, y: 7, type: 'quartz' },
      { x: 13, y: 4, type: 'glowstone' }
    ]
  },
  {
    theme: 'end',
    name: 'End',
    jpName: '果ての世界',
    colors: {
      bg: '#05030a',         // Absolute void dark purple/black
      path: '#ffe082',       // Endstone path
      pathBorder: '#7b1fa2', // Chorus purple glow
      accent: '#9c27b0',
      gridLine: 'rgba(255,255,255,0.06)'
    },
    waypoints: [
      toPixel(0, 7),
      toPixel(3, 7),
      toPixel(3, 2),
      toPixel(12, 2),
      toPixel(12, 7),
      toPixel(15, 7)
    ],
    pathCells: [],
    obstacles: [
      { x: 1, y: 1, type: 'obsidian' },
      { x: 5, y: 5, type: 'chorus' },
      { x: 8, y: 4, type: 'chorus' },
      { x: 14, y: 1, type: 'obsidian' },
      { x: 10, y: 8, type: 'chorus' },
      { x: 14, y: 4, type: 'obsidian' }
    ]
  }
];

// Initialize the path cells dynamically for each stage
STAGES.forEach(stage => {
  stage.pathCells = generatePathCells(stage.waypoints);
});
