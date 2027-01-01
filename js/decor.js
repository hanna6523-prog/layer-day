import {
  DECOR_ITEMS, FLOOR_MAP, FLOOR_ORDER, HOUSE_MOODS, PET_TYPES,
  PLANT_TYPES, ROOF_PLANTS, ROOF_PLOTS, assetUrl, floorLabel,
  getCurrentSeason, getPlantStage, itemObj, makeDefaultRoofPlots,
  makeDefaultRoom, petTypeObj, plantTypeObj, roofPlantObj
} from './config.js';
import {
  clearRoofPlot, displayFloorNum, esc, feedRoofBirds, getUnlockStats,
  getUnlockStatus, harvestRoofPlot, isFloorEnabled, plantRoofPlot,
  playDing, saveConfig, store, waterPlant, waterRoofPlot
} from './store.js';

const STRIP_PLANTS = new Set(['monstera']);
const plantCropCache = new Map();

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

// 계절별 자동 포인트 소품 매핑
const SEASON_ACCENT = {
  lobby: {
    spring: 'sn_spring_blossom_vase',
    summer: 'sn_summer_wind_chime',
    autumn: 'sn_autumn_maple_vase',
    winter: 'sn_winter_mini_tree'
  },
  mind: {
    spring: 'sn_spring_tea_tray',
    summer: 'sn_summer_lemonade_tray',
    autumn: 'sn_autumn_candle_warmer',
    winter: 'sn_winter_cocoa_cushion'
  },
  home: {
    spring: 'sn_spring_picnic_basket',
    summer: 'sn_summer_retro_fan',
    autumn: 'sn_autumn_pumpkin_tray',
    winter: 'sn_winter_stove_heater'
  }
};

// 층별 6단계 자동 채움 설계도 (바닥 접지선·비겹침 구도)
const AUTO_ROOM_BLUEPRINTS = {
  '1F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_1f_0a', kind: 'item', itemId: 'mat_welcome', x: 50, y: 4, scale: 0.94, z: 1 },
      { id: 'auto_1f_0b', kind: 'item', itemId: 'lobby_shoe_bench', x: 24, y: 16, scale: 0.98, z: 2 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_1f_1', kind: 'item', itemId: 'lobby_board', x: 24, y: 53, scale: 0.92, z: 2 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_1f_2', kind: 'item', itemId: 'lobby_umbrella_stand', x: 79, y: 15, scale: 0.94, z: 4 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_1f_3', kind: 'item', itemId: 'mirror_arch_floor', x: 67, y: 17, scale: 0.94, z: 3 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_1f_4', kind: 'item', seasonGroup: 'lobby', x: 86, y: 14, scale: 0.9, z: 5 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_1f_5', kind: 'pet', itemId: 'calico_cat', x: 46, y: 7, scale: 0.88, z: 7 }
    ]}
  ],
  '2F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_2f_0a', kind: 'item', itemId: 'rug_cream', x: 50, y: 4, scale: 0.95, z: 1 },
      { id: 'auto_2f_0b', kind: 'item', itemId: 'armchair_cream', x: 25, y: 16, scale: 0.98, z: 2 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_2f_1', kind: 'item', itemId: 'table_tea', x: 50, y: 10, scale: 0.94, z: 4 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_2f_2', kind: 'item', itemId: 'bookshelf_wood', x: 77, y: 17, scale: 0.98, z: 2 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_2f_3a', kind: 'plant', itemId: 'monstera', x: 13, y: 14, scale: 0.9, z: 5 },
      { id: 'auto_2f_3b', kind: 'item', itemId: 'frame_hanging', x: 26, y: 54, scale: 0.92, z: 2 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_2f_4', kind: 'item', itemId: 'lamp_arch_floor', x: 39, y: 17, scale: 0.92, z: 4 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_2f_5a', kind: 'pet', itemId: 'cheese_cat', x: 63, y: 7, scale: 0.88, z: 7 },
      { id: 'auto_2f_5b', kind: 'item', seasonGroup: 'mind', x: 85, y: 11, scale: 0.84, z: 6 }
    ]}
  ],
  '3F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_3f_0', kind: 'item', itemId: 'yoga_set', x: 50, y: 8, scale: 0.98, z: 2 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_3f_1', kind: 'item', itemId: 'juice_cart', x: 77, y: 16, scale: 0.94, z: 3 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_3f_2', kind: 'plant', itemId: 'olive', x: 15, y: 14, scale: 0.9, z: 5 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_3f_3', kind: 'item', itemId: 'mirror_arch_floor', x: 29, y: 17, scale: 0.94, z: 2 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_3f_4', kind: 'item', itemId: 'plant_monstera_stand', x: 86, y: 14, scale: 0.88, z: 5 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_3f_5', kind: 'pet', itemId: 'cheese_dog', x: 65, y: 7, scale: 0.88, z: 7 }
    ]}
  ],
  '4F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_4f_0a', kind: 'item', itemId: 'rug_jute_round', x: 50, y: 4, scale: 0.94, z: 1 },
      { id: 'auto_4f_0b', kind: 'item', itemId: 'dining_set', x: 56, y: 15, scale: 0.92, z: 3 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_4f_1', kind: 'item', itemId: 'clock_wall', x: 24, y: 54, scale: 0.92, z: 2 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_4f_2', kind: 'item', itemId: 'sofa_cream_3', x: 24, y: 17, scale: 0.9, z: 2 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_4f_3', kind: 'plant', itemId: 'herb', x: 85, y: 14, scale: 0.9, z: 5 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_4f_4', kind: 'item', itemId: 'light_chandelier', x: 50, y: 67, scale: 0.9, z: 6 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_4f_5', kind: 'item', seasonGroup: 'home', x: 38, y: 9, scale: 0.85, z: 5 }
    ]}
  ],
  '5F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_5f_0a', kind: 'item', itemId: 'rug_jute_round', x: 50, y: 4, scale: 0.9, z: 1 },
      { id: 'auto_5f_0b', kind: 'item', itemId: 'desk_study', x: 74, y: 16, scale: 0.98, z: 3 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_5f_1', kind: 'item', itemId: 'bookshelf_wood', x: 23, y: 17, scale: 0.98, z: 2 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_5f_2', kind: 'item', itemId: 'lamp_floor', x: 38, y: 17, scale: 0.94, z: 4 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_5f_3', kind: 'item', itemId: 'clock_wall', x: 74, y: 54, scale: 0.9, z: 2 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_5f_4', kind: 'plant', itemId: 'olive', x: 13, y: 14, scale: 0.88, z: 5 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_5f_5', kind: 'pet', itemId: 'bunny', x: 54, y: 7, scale: 0.88, z: 7 }
    ]}
  ],
  '7F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_7f_0a', kind: 'item', itemId: 'rug_cream', x: 50, y: 4, scale: 0.92, z: 1 },
      { id: 'auto_7f_0b', kind: 'item', itemId: 'desk_walnut_study', x: 26, y: 16, scale: 0.94, z: 3 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_7f_1', kind: 'item', itemId: 'armchair_sage_set', x: 74, y: 16, scale: 0.94, z: 3 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_7f_2', kind: 'plant', itemId: 'monstera', x: 86, y: 14, scale: 0.88, z: 5 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_7f_3', kind: 'item', itemId: 'lobby_board', x: 26, y: 54, scale: 0.9, z: 2 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_7f_4', kind: 'item', itemId: 'lamp_mushroom', x: 46, y: 14, scale: 0.88, z: 5 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_7f_5', kind: 'pet', itemId: 'fishbowl', x: 58, y: 11, scale: 0.88, z: 6 }
    ]}
  ],
  '8F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_8f_0a', kind: 'item', itemId: 'rug_cream', x: 50, y: 4, scale: 0.92, z: 1 },
      { id: 'auto_8f_0b', kind: 'item', itemId: 'piano_wood', x: 25, y: 16, scale: 0.98, z: 3 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_8f_1', kind: 'item', itemId: 'easel_art', x: 76, y: 16, scale: 0.94, z: 3 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_8f_2', kind: 'item', itemId: 'lp_player', x: 52, y: 15, scale: 0.92, z: 4 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_8f_3', kind: 'item', itemId: 'beanbag_sage', x: 64, y: 9, scale: 0.9, z: 5 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_8f_4', kind: 'item', itemId: 'hobby_headset_cat', x: 38, y: 10, scale: 0.88, z: 6 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_8f_5', kind: 'pet', itemId: 'calico_cat', x: 83, y: 7, scale: 0.86, z: 7 }
    ]}
  ],
  '9F': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_9f_0a', kind: 'item', itemId: 'rug_cream', x: 50, y: 4, scale: 0.95, z: 1 },
      { id: 'auto_9f_0b', kind: 'item', itemId: 'tent_kids', x: 52, y: 14, scale: 0.92, z: 3 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_9f_1', kind: 'item', itemId: 'desk_kids_oak', x: 78, y: 16, scale: 0.95, z: 3 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_9f_2', kind: 'item', itemId: 'toy_box', x: 37, y: 9, scale: 0.88, z: 4 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_9f_3', kind: 'item', itemId: 'mobile_star', x: 50, y: 63, scale: 0.92, z: 5 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_9f_4', kind: 'item', itemId: 'bed_bunk_kids', x: 22, y: 17, scale: 0.94, z: 2 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_9f_5', kind: 'pet', itemId: 'bunny', x: 66, y: 7, scale: 0.88, z: 7 }
    ]}
  ],
  'B1': [
    { req: { days: 0, habits: 0 }, label: '입주 기본', objs: [
      { id: 'auto_b1_0a', kind: 'item', itemId: 'bed_wood', x: 26, y: 16, scale: 0.95, z: 2 },
      { id: 'auto_b1_0b', kind: 'item', itemId: 'lantern_camp', x: 76, y: 13, scale: 0.92, z: 5 }
    ]},
    { req: { days: 1, habits: 2 }, label: '기록 1일 또는 습관 2회', objs: [
      { id: 'auto_b1_1', kind: 'item', itemId: 'rocking_chair', x: 72, y: 16, scale: 0.94, z: 3 }
    ]},
    { req: { days: 2, habits: 4 }, label: '기록 2일 또는 습관 4회', objs: [
      { id: 'auto_b1_2', kind: 'item', itemId: 'mobile_star', x: 50, y: 63, scale: 0.94, z: 5 }
    ]},
    { req: { days: 3, habits: 7 }, label: '기록 3일 또는 습관 7회', objs: [
      { id: 'auto_b1_3', kind: 'item', itemId: 'lamp_candle_lantern', x: 54, y: 11, scale: 0.92, z: 5 }
    ]},
    { req: { days: 5, habits: 10 }, label: '기록 5일 또는 습관 10회', objs: [
      { id: 'auto_b1_4', kind: 'item', itemId: 'wall_wreath_star', x: 26, y: 55, scale: 0.92, z: 2 }
    ]},
    { req: { days: 7, habits: 15 }, label: '기록 7일 또는 습관 15회', objs: [
      { id: 'auto_b1_5', kind: 'pet', itemId: 'cheese_cat', x: 44, y: 7, scale: 0.88, z: 7 }
    ]}
  ]
};

export function playWaterSound() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    [520, 680, 860, 1120].forEach((f, i) => {
      const t = ac.currentTime + i * 0.085;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.78, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.32, t + 0.09);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.15);
    });
  } catch {}
}

export function playBirdSound() {
  if (!store.config.soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    [
      { start: 0.02, f1: 2100, f2: 3300, f3: 2500, dur: 0.13 },
      { start: 0.19, f1: 2400, f2: 3650, f3: 2800, dur: 0.14 },
      { start: 0.37, f1: 2200, f2: 3400, f3: 3000, dur: 0.11 }
    ].forEach((c) => {
      const t = ac.currentTime + c.start;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(c.f1, t);
      osc.frequency.exponentialRampToValueAtTime(c.f2, t + c.dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(c.f3, t + c.dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + c.dur);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t); osc.stop(t + c.dur + 0.02);
    });
  } catch {}
}

function ensureFxStyle() {
  if (document.getElementById('layerDayFxStyle')) return;
  const st = document.createElement('style');
  st.id = 'layerDayFxStyle';
  st.textContent = `
    .stage-fx-layer { position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:45; border-radius:inherit; }
    .stage-fx-glow { position:absolute; inset:0; animation: fxGlowFade 1.1s ease-out forwards; }
    .stage-fx-glow.water { background: radial-gradient(circle at 50% 50%, rgba(110,196,255,0.44), transparent 70%); }
    .stage-fx-glow.bird { background: radial-gradient(circle at 70% 28%, rgba(255,214,102,0.42), transparent 68%); }
    .stage-fx-glow.harvest { background: radial-gradient(circle at 50% 45%, rgba(255,222,120,0.48), transparent 68%); }
    .fx-part { position:absolute; font-size:1.75rem; will-change:transform,opacity; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.18)); }
    .fx-drop { animation: fxDropAnim 1.15s cubic-bezier(0.22,0.8,0.36,1) forwards; }
    .fx-rise { animation: fxRiseAnim 1.25s ease-out forwards; }
    .fx-bird { animation: fxBirdAnim 1.45s ease-out forwards; }
    .auto-stage-pill {
      position:absolute; top:9px; left:10px; z-index:25;
      background:rgba(255,252,246,0.88); color:#3F362D;
      border:1px solid rgba(125,105,82,0.22); border-radius:999px;
      padding:3px 10px; font-size:0.74rem; font-weight:800;
      backdrop-filter:blur(4px); pointer-events:none;
    }
    .auto-step-list { display:flex; flex-direction:column; gap:6px; margin-top:8px; }
    .auto-step-row {
      display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:7px 10px; border-radius:11px; font-size:0.82rem;
      background:rgba(125,105,82,0.06); border:1px solid rgba(125,105,82,0.12);
    }
    .auto-step-row.done { background:rgba(94,122,97,0.10); border-color:rgba(94,122,97,0.26); }
    .auto-step-badge { font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:999px; flex-shrink:0; }
    .auto-step-row.done .auto-step-badge { background:#4E6E52; color:#fff; }
    .auto-step-row:not(.done) .auto-step-badge { background:rgba(0,0,0,0.07); color:#6B6258; }
    .auto-progress-bar { height:7px; border-radius:999px; background:rgba(125,105,82,0.14); overflow:hidden; margin-top:6px; }
    .auto-progress-fill { height:100%; border-radius:999px; background:#5E7A61; transition:width 0.3s ease; }
    @keyframes fxGlowFade { 0% { opacity:0; } 25% { opacity:1; } 100% { opacity:0; } }
    @keyframes fxDropAnim {
      0% { opacity:0; transform: translate(-50%, -32px) scale(0.6); }
      20% { opacity:1; transform: translate(-50%, 0) scale(1.15); }
      85% { opacity:1; transform: translate(-50%, 54px) scale(0.95); }
      100% { opacity:0; transform: translate(-50%, 72px) scale(0.5); }
    }
    @keyframes fxRiseAnim {
      0% { opacity:0; transform: translate(-50%, 14px) scale(0.5); }
      25% { opacity:1; transform: translate(-50%, -12px) scale(1.2); }
      100% { opacity:0; transform: translate(-50%, -66px) scale(0.85); }
    }
    @keyframes fxBirdAnim {
      0% { opacity:0; transform: translate(-44px, 24px) scale(0.7) rotate(-8deg); }
      30% { opacity:1; transform: translate(0, -6px) scale(1.2) rotate(4deg); }
      68% { opacity:1; transform: translate(34px, -24px) scale(1.1) rotate(-5deg); }
      100% { opacity:0; transform: translate(66px, -48px) scale(0.85) rotate(6deg); }
    }
  `;
  document.head.appendChild(st);
}

export function spawnStageFx(kind, targetPos = null) {
  ensureFxStyle();
  const stage = document.querySelector('.roof-living-stage') || document.querySelector('.iso-stage') || document.querySelector('#appMain');
  if (!stage) return;
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';

  const layer = document.createElement('div');
  layer.className = 'stage-fx-layer';
  const glow = document.createElement('div');
  glow.className = `stage-fx-glow ${kind}`;
  layer.appendChild(glow);

  const cx = targetPos?.x ?? 50;
  const cy = targetPos?.y ?? 42;

  const items = kind === 'water'
    ? (targetPos
      ? [
          { emo: '💧', cls: 'fx-drop', x: cx - 5, y: Math.max(8, cy - 18), d: 0 },
          { emo: '💧', cls: 'fx-drop', x: cx, y: Math.max(6, cy - 22), d: 0.08 },
          { emo: '💧', cls: 'fx-drop', x: cx + 5, y: Math.max(8, cy - 18), d: 0.14 },
          { emo: '✨', cls: 'fx-rise', x: cx, y: cy, d: 0.18 },
          { emo: '🌱', cls: 'fx-rise', x: cx + 4, y: cy + 2, d: 0.24 }
        ]
      : [
          { emo: '💧', cls: 'fx-drop', x: 14, y: 24, d: 0 },
          { emo: '💧', cls: 'fx-drop', x: 35, y: 18, d: 0.07 },
          { emo: '💧', cls: 'fx-drop', x: 50, y: 16, d: 0.13 },
          { emo: '💧', cls: 'fx-drop', x: 66, y: 18, d: 0.19 },
          { emo: '💧', cls: 'fx-drop', x: 86, y: 24, d: 0.25 },
          { emo: '✨', cls: 'fx-rise', x: 35, y: 46, d: 0.16 },
          { emo: '🌿', cls: 'fx-rise', x: 50, y: 46, d: 0.22 },
          { emo: '✨', cls: 'fx-rise', x: 66, y: 46, d: 0.28 }
        ])
    : kind === 'harvest'
      ? [
          { emo: '✨', cls: 'fx-rise', x: cx - 10, y: cy, d: 0 },
          { emo: '✦', cls: 'fx-rise', x: cx, y: cy - 6, d: 0.08 },
          { emo: '🌸', cls: 'fx-rise', x: cx + 10, y: cy, d: 0.14 },
          { emo: '💛', cls: 'fx-rise', x: cx, y: cy + 4, d: 0.2 }
        ]
      : [
          { emo: '🌱', cls: 'fx-drop', x: 68, y: 24, d: 0 },
          { emo: '🌱', cls: 'fx-drop', x: 76, y: 28, d: 0.08 },
          { emo: '🐦', cls: 'fx-bird', x: 46, y: 34, d: 0.05 },
          { emo: '🕊️', cls: 'fx-bird', x: 64, y: 28, d: 0.16 },
          { emo: '🎵', cls: 'fx-rise', x: 72, y: 24, d: 0.22 },
          { emo: '✨', cls: 'fx-rise', x: 78, y: 20, d: 0.28 }
        ];

  items.forEach((p) => {
    const sp = document.createElement('span');
    sp.className = `fx-part ${p.cls}`;
    sp.textContent = p.emo;
    sp.style.left = `${p.x}%`;
    sp.style.top = `${p.y}%`;
    sp.style.animationDelay = `${p.d}s`;
    layer.appendChild(sp);
  });

  stage.appendChild(layer);
  setTimeout(() => layer.remove(), 1700);
}

function cropPlantStage(img, idx, forceStrip) {
  const nw = img.naturalWidth || 0;
  const nh = img.naturalHeight || 0;
  if (!nw || !nh) return '';
  const ratio = nw / nh;
  const cols = (forceStrip || ratio >= 2.2) ? 4 : (ratio <= 0.45 ? 1 : 2);
  const rows = cols === 4 ? 1 : (cols === 1 ? 4 : 2);
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const cw = Math.floor(nw / cols);
  const ch = Math.floor(nh / rows);

  const tmp = document.createElement('canvas');
  tmp.width = cw; tmp.height = ch;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, col * cw, row * ch, cw, ch, 0, 0, cw, ch);

  const imgData = tctx.getImageData(0, 0, cw, ch);
  const d = imgData.data;
  const padX = Math.max(2, Math.floor(cw * 0.025));
  const padY = Math.max(2, Math.floor(ch * 0.02));
  let minX = cw, minY = ch, maxX = -1, maxY = -1;

  for (let y = padY; y < ch - padY; y++) {
    for (let x = padX; x < cw - padX; x++) {
      const i = (y * cw + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 24 || (r > 246 && g > 246 && b > 246)) {
        d[i + 3] = 0;
      } else {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  tctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) return tmp.toDataURL('image/png');
  const margin = 4;
  const bx = Math.max(0, minX - margin);
  const by = Math.max(0, minY - margin);
  const bw = Math.min(cw - bx, maxX - minX + margin * 2);
  const bh = Math.min(ch - by, maxY - minY + margin * 2);

  const out = document.createElement('canvas');
  out.width = bw; out.height = bh;
  out.getContext('2d').drawImage(tmp, bx, by, bw, bh, 0, 0, bw, bh);
  return out.toDataURL('image/png');
}

export function renderPlantSpriteHtml(plantTypeId, water = 0) {
  const pt = plantTypeObj(plantTypeId || 'monstera');
  const st = getPlantStage(water);
  const idx = Math.max(0, Math.min(3, st.stage - 1));
  const mode = STRIP_PLANTS.has(pt.id) ? 'strip' : 'grid';
  return `<div class="plant-sprite-box" data-plant-file="${pt.file}" data-plant-alt="${pt.altFile || ''}" data-plant-idx="${idx}" data-plant-mode="${mode}" title="${esc(pt.ko)} (${st.ko})"></div>`;
}

export function hydratePlantSprites(root = document) {
  root.querySelectorAll('.plant-sprite-box[data-plant-file]').forEach((el) => {
    const file = el.dataset.plantFile;
    const alt = el.dataset.plantAlt;
    const idx = Number(el.dataset.plantIdx || 0);
    const forceStrip = el.dataset.plantMode === 'strip';
    const key = `${file}#${idx}`;

    const setImg = (url) => {
      el.style.backgroundImage = '';
      el.innerHTML = `<img class="plant-crop-img" src="${url}" alt="화분" draggable="false" />`;
    };
    const setFallbackCss = (src) => {
      el.innerHTML = '';
      el.style.backgroundImage = `url("${src}")`;
      if (forceStrip) {
        el.style.backgroundSize = '400% 100%';
        el.style.backgroundPosition = `${idx * 33.333}% 100%`;
      } else {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        el.style.backgroundSize = '200% 200%';
        el.style.backgroundPosition = `${col * 100}% ${row * 100}%`;
      }
    };

    if (plantCropCache.has(key)) { setImg(plantCropCache.get(key)); return; }

    const loadSrc = (fname, isRetry) => {
      const probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = () => {
        try {
          const cropped = cropPlantStage(probe, idx, forceStrip);
          if (cropped) { plantCropCache.set(key, cropped); setImg(cropped); return; }
        } catch {}
        setFallbackCss(assetUrl(fname));
      };
      probe.onerror = () => {
        if (!isRetry && alt && alt !== fname) loadSrc(alt, true);
        else el.innerHTML = '<span style="font-size:2.1rem;">🪴</span>';
      };
      probe.src = assetUrl(fname);
    };
    loadSrc(file, false);
  });
}

function getRoom(floorId) {
  if (!store.decor.rooms[floorId] || !Array.isArray(store.decor.rooms[floorId].placed)) {
    store.decor.rooms[floorId] = makeDefaultRoom(floorId);
  }
  return store.decor.rooms[floorId];
}

function getProgressMetrics() {
  const stats = getUnlockStats() || {};
  const dayProbe = getUnlockStatus({ unlock: { type: 'days', need: 9999, label: '' } }, stats);
  const habitProbe = getUnlockStatus({ unlock: { type: 'habits', need: 9999, label: '' } }, stats);
  const waterProbe = getUnlockStatus({ unlock: { type: 'water', need: 9999, label: '' } }, stats);
  return {
    days: Number(dayProbe?.cur ?? stats.days ?? (store.decor.stageLitDates || []).length ?? 0),
    habits: Number(habitProbe?.cur ?? stats.habits ?? 0),
    water: Number(waterProbe?.cur ?? stats.water ?? 0)
  };
}

function resolveBlueprintObj(spec) {
  const season = getCurrentSeason();
  const itemId = spec.seasonGroup
    ? (SEASON_ACCENT[spec.seasonGroup]?.[season] || SEASON_ACCENT[spec.seasonGroup]?.winter || 'sn_winter_mini_tree')
    : spec.itemId;
  const sc = Number(spec.scale || 1);
  return {
    id: spec.id,
    kind: spec.kind,
    itemId,
    x: spec.x,
    y: spec.y,
    scale: sc,
    wScale: sc,
    hScale: sc,
    lockRatio: true,
    flip: Boolean(spec.flip),
    rot: Number(spec.rot || 0),
    z: Number(spec.z || 3)
  };
}

function evaluateAutoRoom(floorId) {
  const steps = AUTO_ROOM_BLUEPRINTS[floorId] || AUTO_ROOM_BLUEPRINTS['2F'];
  const metrics = getProgressMetrics();
  const placed = [];
  const stepStates = steps.map((step, idx) => {
    const unlocked = idx === 0
      || metrics.days >= step.req.days
      || metrics.habits >= step.req.habits;
    const resolvedObjs = step.objs.map(resolveBlueprintObj);
    if (unlocked) {
      resolvedObjs.forEach((o) => {
        if (o.kind === 'plant' && !store.decor.plants[floorId]) {
          store.decor.plants[floorId] = { type: o.itemId || 'monstera', water: 0 };
        }
        placed.push(o);
      });
    }
    const names = resolvedObjs.map((o) => getObjMeta(o, floorId).name).join(' · ');
    return { idx, label: step.label, unlocked, names, objs: resolvedObjs };
  });

  // 다른 화면(우리 집 보기 등)에서도 자동 채움 방이 그대로 보이도록 메모리 동기화
  const room = getRoom(floorId);
  room.placed = placed;

  const unlockedSteps = stepStates.filter((s) => s.unlocked).length;
  const nextStep = stepStates.find((s) => !s.unlocked) || null;
  return { placed, stepStates, unlockedSteps, totalSteps: steps.length, nextStep, metrics };
}

function getObjMeta(obj, floorId) {
  if (obj.kind === 'plant') {
    const pl = store.decor.plants[floorId] || { type: obj.itemId || 'monstera', water: 0 };
    const pt = plantTypeObj(pl.type);
    const st = getPlantStage(pl.water);
    return { name: `${pt.ko} (${st.ko})`, baseW: 15, anim: 'breath', plant: pl };
  }
  if (obj.kind === 'pet') {
    const p = petTypeObj(obj.itemId);
    return { name: p.ko, baseW: p.baseW || 13, file: p.file, icon: p.icon, anim: 'breath', pet: p };
  }
  const it = itemObj(obj.itemId);
  return it
    ? { name: it.ko, baseW: it.baseW || 18, file: it.file, icon: it.icon, anim: it.anim || '' }
    : { name: '소품', baseW: 16, file: '', icon: '🛋️', anim: '' };
}

function computeObjBox(obj, meta) {
  const sc = clamp(Number(obj.scale || 1), 0.4, 2.2);
  const wScale = clamp(Number(obj.wScale ?? sc), 0.4, 2.2);
  const hScale = clamp(Number(obj.hScale ?? sc), 0.4, 2.2);
  const baseW = meta.baseW || 18;
  const wPct = Math.round(clamp(baseW * wScale, 7, 68) * 10) / 10;
  const hPct = Math.round(clamp(baseW * 1.45 * hScale, 10, 88) * 10) / 10;
  return { wPct, hPct };
}

// 기존 상점 모달 호출 호환용 → '자동 채움 도감' 안내 창으로 전환
export function openShopModal(ctx, mode, onRerender, toast) {
  const modal = document.getElementById('shopModal');
  const body = document.getElementById('shopBody');
  const titleEl = document.getElementById('shopModalTitle');
  if (!modal || !body) return;

  const enabledIndoor = FLOOR_ORDER.filter((id) => id !== 'RF' && isFloorEnabled(id));
  const metrics = getProgressMetrics();
  titleEl.textContent = '🏡 우리 집 자동 채움 도감';

  body.innerHTML = `
    <div class="row-sub" style="margin-bottom:10px;line-height:1.5;">
      하루 기록(<b>${metrics.days}일</b>)과 습관 체크(<b>${metrics.habits}회</b>)가 쌓이면<br/>
      각 방의 가구·계절 소품·반려동물이 저절로 채워져요.
    </div>
    <div class="auto-step-list">
      ${enabledIndoor.map((fid) => {
        const lbl = floorLabel(fid, ctx.lang, store.config.devotionOn);
        const info = evaluateAutoRoom(fid);
        const full = info.unlockedSteps >= info.totalSteps;
        return `
          <div class="auto-step-row ${full ? 'done' : ''}" data-jump-auto-floor="${fid}" style="cursor:pointer;">
            <div>
              <div style="font-weight:800;">${displayFloorNum(fid)} ${esc(lbl.name)}</div>
              <div class="row-sub" style="font-size:0.75rem;">
                ${info.nextStep ? `다음: ${esc(info.nextStep.names)}` : '모든 소품이 채워졌어요 ✨'}
              </div>
            </div>
            <span class="auto-step-badge">${info.unlockedSteps}/${info.totalSteps}</span>
          </div>`;
      }).join('')}
    </div>
  `;

  body.querySelectorAll('[data-jump-auto-floor]').forEach((row) => {
    row.onclick = () => {
      ctx.decorFloor = row.dataset.jumpAutoFloor;
      modal.classList.remove('open');
      if (onRerender) onRerender();
    };
  });

  modal.classList.add('open');
}

function renderLivingRooftopCard(ctx) {
  const rf = store.decor.rooftop || { water: 0, birdVisits: 0, plots: makeDefaultRoofPlots(), harvested: 0 };
  if (!Array.isArray(rf.plots) || rf.plots.length !== 5) rf.plots = makeDefaultRoofPlots();
  const waterDrops = store.decor.waterDrops || 0;
  const seeds = store.decor.seeds || 0;
  const anyFlower = rf.plots.some((p) => p && p.growth >= 2);
  const anyReady = rf.plots.some((p) => p && p.growth >= 3);
  const showBirdA = (rf.birdVisits || 0) > 0 || anyFlower;
  const showBirdB = (rf.birdVisits || 0) >= 2 || anyReady;
  const selSlot = typeof ctx.selectedRoofSlot === 'number' ? ctx.selectedRoofSlot : null;
  const selPlotData = selSlot !== null ? rf.plots[selSlot] : null;
  const selMeta = selSlot !== null ? ROOF_PLOTS[selSlot] : null;
  const dragSeedObj = roofPlantObj(ctx.dragSeedId || 'tulip');

  const plotButtonsHtml = ROOF_PLOTS.map((p) => {
    const slot = rf.plots[p.idx];
    if (!slot) {
      return `
        <button class="roof-plot-spot" data-roof-slot="${p.idx}" style="left:${p.left}%;bottom:${p.bottom}%;" type="button" title="${esc(p.label)}에 심기">
          <span class="roof-plot-emo">➕</span>
          <span class="roof-plot-lbl">심기</span>
        </button>`;
    }
    const pl = roofPlantObj(slot.plantId);
    const g = Math.max(0, Math.min(3, Number(slot.growth || 0)));
    const ready = g >= 3;
    return `
      <button class="roof-plot-spot planted ${ready ? 'ready-harvest' : ''}"
              data-roof-slot="${p.idx}"
              style="left:${p.left}%;bottom:${p.bottom}%;"
              type="button"
              title="${esc(pl.ko)} · ${esc(pl.stageNames[g])}">
        <span class="roof-plot-emo">${pl.stages[g]}</span>
        <span class="roof-plot-lbl">${ready ? '✨ 수확!' : pl.stageNames[g]}</span>
      </button>`;
  }).join('');

  return `
    <section class="card" style="padding:10px 11px;">
      <div class="roof-living-stage" id="roofLivingStage">
        <img class="room-bg-img" src="${assetUrl('roof_bg.png')}" alt="옥상 텃밭"
             onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${assetUrl('room_rf_rooftop.png')}';}" />
        ${plotButtonsHtml}
        ${showBirdA ? `<span class="roof-bird-roam bird-a" aria-hidden="true">🐦</span>` : ''}
        ${showBirdB ? `<span class="roof-bird-roam bird-b" aria-hidden="true">🕊️</span>` : ''}
      </div>

      <div class="roof-drag-tray">
        <button class="roof-drag-pill" data-roof-drag="seed" data-seed-id="${dragSeedObj.id}" type="button" title="화분 안으로 끌어 심기">
          ${dragSeedObj.icon} ${esc(dragSeedObj.ko)} 끌어 심기
        </button>
        <button class="roof-drag-pill water-pill" data-roof-drag="water" type="button" title="화분 위로 끌어 물 주기">
          💧 물 끌어 주기 (${waterDrops})
        </button>
        <button class="btn btn-soft btn-sm" style="margin-left:auto;padding:3px 8px;font-size:0.74rem;" data-cycle-drag-seed="1" type="button">씨앗 바꾸기 ↻</button>
      </div>

      <div class="decor-action-bar" style="grid-template-columns:repeat(2,1fr);margin-top:7px;">
        <button class="btn btn-primary ${waterDrops > 0 ? 'sparkle-btn' : ''}" data-water-plant="RF" type="button">💧 전체 물 주기 (${waterDrops})</button>
        <button class="btn btn-soft ${seeds > 0 ? 'sparkle-btn' : ''}" data-feed-birds="1" type="button">🌱 새 모이 주기 (${seeds})</button>
      </div>

      <div class="row-sub" style="margin-top:6px;text-align:center;">
        💧 물 주기 <b>${rf.water || 0}회</b> · 🐦 새 방문 <b>${rf.birdVisits || 0}회</b> · 🧺 수확 <b>${rf.harvested || 0}회</b>
      </div>
      <div class="row-sub" style="margin-top:2px;text-align:center;font-size:0.74rem;">
        💡 위 씨앗·물을 화분으로 끌어 놓거나, 화분을 톡 눌러 골라 심고 키워보세요!
      </div>

      ${selMeta ? `
        <div class="decor-panel-box" style="margin-top:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
            <span style="font-size:0.84rem;font-weight:900;">🪴 ${esc(selMeta.label)} ${selPlotData ? `(${esc(roofPlantObj(selPlotData.plantId).ko)} · ${selPlotData.growth + 1}/4단계)` : '· 무엇을 심을까요?'}</span>
            <div style="display:flex;gap:4px;">
              ${selPlotData && selPlotData.growth < 3 ? `<button class="btn btn-primary btn-sm" style="padding:3px 8px;" data-water-roof-slot="${selSlot}" type="button">💧 물 주기</button>` : ''}
              ${selPlotData ? `<button class="btn btn-danger btn-sm" style="padding:3px 7px;" data-clear-roof-slot="${selSlot}" type="button">비우기</button>` : ''}
              <button class="btn btn-soft btn-sm" style="padding:3px 7px;" data-close-roof-picker="1" type="button">닫기</button>
            </div>
          </div>
          <div class="tag-pick">
            ${ROOF_PLANTS.map((pl) => `
              <button class="tag-btn ${selPlotData?.plantId === pl.id ? 'selected' : ''}" data-plant-roof="${selSlot}:${pl.id}" type="button">
                ${pl.icon} ${esc(pl.ko)}
              </button>`).join('')}
          </div>
        </div>` : ''}
    </section>`;
}

export function renderDecorView(ctx, { isFloorMode = false } = {}) {
  ensureFxStyle();
  if (isFloorMode) return renderLivingRooftopCard(ctx);

  const enabledIndoor = FLOOR_ORDER.filter((id) => id !== 'RF' && isFloorEnabled(id));
  const fallbackFid = enabledIndoor.includes('2F') ? '2F' : (enabledIndoor[0] || '1F');
  const fid = enabledIndoor.includes(ctx.decorFloor) ? ctx.decorFloor : fallbackFid;
  ctx.decorFloor = fid;

  const floorChips = enabledIndoor.map((id) => {
    const lbl = floorLabel(id, ctx.lang, store.config.devotionOn);
    const dNum = displayFloorNum(id);
    return `<button class="chip ${id === fid ? 'active' : ''}" data-decor-floor="${id}" type="button">${dNum} ${esc(lbl.name)}</button>`;
  }).join('');

  const room = getRoom(fid);
  const autoInfo = evaluateAutoRoom(fid);
  const pct = Math.round((autoInfo.unlockedSteps / Math.max(1, autoInfo.totalSteps)) * 100);

  const placedHtml = autoInfo.placed.map((obj) => {
    const meta = getObjMeta(obj, fid);
    const { wPct, hPct } = computeObjBox(obj, meta);
    const rot = Number(obj.rot || 0);
    const animCls = meta.anim ? `anim-${meta.anim}` : '';
    const inner = obj.kind === 'plant'
      ? renderPlantSpriteHtml(meta.plant.type, meta.plant.water)
      : `<img src="${assetUrl(meta.file)}" alt="${esc(meta.name)}" draggable="false" onerror="this.style.display='none';this.parentElement.innerHTML='<span style=font-size:2.3rem>${meta.icon}</span>';" />`;
    return `
      <div class="free-obj ${animCls}"
           data-obj-id="${obj.id}"
           style="left:${obj.x}%;bottom:${obj.y}%;width:${wPct}%;height:${hPct}%;z-index:${obj.z || 3};cursor:pointer;">
        <div class="obj-inner" style="transform:scaleX(${obj.flip ? -1 : 1}) rotate(${rot}deg);">${inner}</div>
      </div>`;
  }).join('');

  const helpBoxHtml = ctx.showDecorHelp ? `
    <div class="decor-help-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b>🏡 자동 채움 방 안내</b>
        <button class="btn btn-soft btn-sm" style="padding:2px 8px;" data-toggle-decor-help="1" type="button">닫기</button>
      </div>
      <div>• 따로 배치하지 않아도 <b>하루 기록과 습관 체크</b>가 쌓이면 방이 저절로 채워져요.</div>
      <div>• 계절에 따라 소품이 바뀌고, 방 안의 반려동물이나 화분을 톡 눌러 교감할 수 있어요.</div>
    </div>` : '';

  const waterReady = (store.decor.waterDrops || 0) > 0;
  const moodId = room.mood || store.config.houseMood || 'french_wood';
  const mood = HOUSE_MOODS.find((m) => m.id === moodId) || HOUSE_MOODS[0];
  const fMeta = FLOOR_MAP[fid];
  const bgMode = room.bgMode || 'wide';
  const useHeroBg = (bgMode === 'hero' && Boolean(fMeta?.roomImg)) || (bgMode === 'alt' && Boolean(fMeta?.altRoomImg));
  const stageBgSrc = bgMode === 'alt' && fMeta?.altRoomImg
    ? fMeta.altRoomImg
    : (bgMode === 'hero' && fMeta?.roomImg ? fMeta.roomImg : 'room_bg_wide.png');
  const bgBtnLabel = bgMode === 'wide'
    ? '🖼️ 방 그림'
    : (bgMode === 'hero' && fMeta?.altRoomImg ? '💻 서재 그림' : '🪵 빈 방');
  const darkWall = mood.id === 'night_cottage' && !useHeroBg;

  const plant = store.decor.plants[fid] || { type: 'monstera', water: 0 };
  const plantSt = getPlantStage(plant.water);
  const seasonNames = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  const curSeasonName = seasonNames[getCurrentSeason()] || '계절';

  return `
    ${helpBoxHtml}
    <section class="card" style="padding:11px 12px;">
      <div class="chip-bar" style="margin-bottom:8px;">${floorChips}</div>

      <div class="iso-stage ${darkWall ? 'dark-wall' : ''}" data-stage-floor="${fid}" style="background:${mood.wall};margin-bottom:0;">
        <img class="room-bg-img" src="${assetUrl(stageBgSrc)}" alt="방 배경"
             onerror="const s=Number(this.dataset.fb||0);if(s===0){this.dataset.fb='1';this.src='${assetUrl('Room_bg_wide.png')}';}else if(s===1){this.dataset.fb='2';this.src='${assetUrl('room_bg_iso.png')}';}else if(s===2){this.dataset.fb='3';this.src='${assetUrl('room_bg_luxury.png')}';}" />
        ${useHeroBg ? '' : `<div class="room-tint" style="background:${mood.tint};"></div>`}
        <span class="auto-stage-pill">✨ 자동 채움 ${autoInfo.unlockedSteps}/${autoInfo.totalSteps} · ${curSeasonName}</span>
        ${placedHtml}
      </div>

      <div class="decor-action-bar" style="grid-template-columns:repeat(2,1fr);margin-top:8px;">
        <button class="btn btn-soft" data-toggle-bgmode="${fid}" type="button">${bgBtnLabel}</button>
        <button class="btn ${ctx.showPlantPanel ? 'btn-primary' : 'btn-soft'} ${waterReady && !ctx.showPlantPanel ? 'sparkle-btn' : ''}" data-toggle-plant-panel="1" type="button">🪴 화분·분위기</button>
      </div>

      ${ctx.showPlantPanel ? `
        <div class="decor-panel-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
            <span style="font-size:0.86rem;font-weight:900;">🪴 자라는 화분 (${plantSt.icon} ${plantSt.ko} · ${plant.water}💧)</span>
            <button class="btn btn-primary btn-sm ${waterReady ? 'sparkle-btn' : ''}" data-water-plant="${fid}" type="button">💧 물 주기 (${store.decor.waterDrops || 0})</button>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label>화분 종류</label>
              <select class="input" data-plant-type="${fid}">
                ${PLANT_TYPES.map((p) => `<option value="${p.id}" ${plant.type === p.id ? 'selected' : ''}>${esc(p.ko)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>이 방 분위기</label>
              <select class="input" data-room-mood="${fid}">
                ${HOUSE_MOODS.map((m) => `<option value="${m.id}" ${moodId === m.id ? 'selected' : ''}>${esc(m.ko)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>` : ''}
    </section>

    <section class="card" style="padding:11px 12px;">
      <div class="card-head" style="margin-bottom:4px;">
        <div class="card-title" style="font-size:0.95rem;">🏡 자동 채움 현황</div>
        <button class="btn btn-soft btn-sm" data-open-shop="indoor" type="button">전체 방 보기</button>
      </div>
      <div class="row-sub">
        현재 기록 <b>${autoInfo.metrics.days}일</b> · 습관 <b>${autoInfo.metrics.habits}회</b>
        ${autoInfo.nextStep
          ? `· 다음 도착: <b>${esc(autoInfo.nextStep.names)}</b>`
          : '· 이 방이 모두 채워졌어요 ✨'}
      </div>
      <div class="auto-progress-bar"><div class="auto-progress-fill" style="width:${pct}%;"></div></div>

      <div class="auto-step-list">
        ${autoInfo.stepStates.map((st) => `
          <div class="auto-step-row ${st.unlocked ? 'done' : ''}">
            <div style="min-width:0;">
              <div style="font-weight:800;">${esc(st.names)}</div>
              <div class="row-sub" style="font-size:0.74rem;">${esc(st.label)}</div>
            </div>
            <span class="auto-step-badge">${st.unlocked ? '✓ 채워짐' : '예정'}</span>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

// 기존 외부 호출 호환 유지 (자동 채움 모드에서는 슬라이더 미사용)
export function bindDecorSliders() {}

export function bindRoofDrag(root, ctx, rerender, toast) {
  const stage = root.querySelector('#roofLivingStage');
  if (!stage) return;
  const pills = root.querySelectorAll('.roof-drag-pill[data-roof-drag]');
  if (!pills.length) return;

  pills.forEach((pill) => {
    pill.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const dragKind = pill.dataset.roofDrag;
      const seedId = pill.dataset.seedId || ctx.dragSeedId || 'tulip';
      const plObj = roofPlantObj(seedId);
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      let hoveredEl = null;

      const ghost = document.createElement('div');
      ghost.className = 'roof-drag-ghost';
      ghost.textContent = dragKind === 'water' ? '💧' : plObj.icon;
      ghost.style.left = `${startX}px`;
      ghost.style.top = `${startY}px`;
      ghost.style.opacity = '0';
      document.body.appendChild(ghost);

      try { pill.setPointerCapture(e.pointerId); } catch {}

      const findPlotAt = (cx, cy) => {
        const spots = stage.querySelectorAll('.roof-plot-spot[data-roof-slot]');
        let best = null;
        let bestDist = 56;
        spots.forEach((sp) => {
          const r = sp.getBoundingClientRect();
          const mx = r.left + r.width / 2;
          const my = r.top + r.height / 2;
          const d = Math.hypot(cx - mx, cy - my);
          if (d < bestDist) { bestDist = d; best = sp; }
        });
        return best;
      };

      const onMove = (ev) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
          moved = true;
          ghost.style.opacity = '1';
        }
        if (!moved) return;
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
        const hit = findPlotAt(ev.clientX, ev.clientY);
        if (hoveredEl && hoveredEl !== hit) hoveredEl.classList.remove('drop-hover');
        hoveredEl = hit;
        if (hoveredEl) hoveredEl.classList.add('drop-hover');
      };

      const onEnd = (ev) => {
        pill.removeEventListener('pointermove', onMove);
        pill.removeEventListener('pointerup', onEnd);
        pill.removeEventListener('pointercancel', onEnd);
        try { pill.releasePointerCapture(ev.pointerId); } catch {}
        if (hoveredEl) hoveredEl.classList.remove('drop-hover');
        ghost.remove();

        if (!moved) {
          if (dragKind === 'seed') toast('👆 이 씨앗을 손가락으로 끌어 위 화분 안에 놓아보세요!');
          else toast('👆 물방울을 끌어 화분 위에 놓거나 아래 [전체 물 주기]를 눌러보세요!');
          return;
        }

        const hit = findPlotAt(ev.clientX, ev.clientY);
        if (!hit) { toast('나무 화분 흙 안으로 쏙 넣어주세요!'); return; }
        const slotIdx = Number(hit.dataset.roofSlot);
        const plotMeta = ROOF_PLOTS[slotIdx];
        const fxPos = plotMeta ? { x: plotMeta.left, y: 100 - plotMeta.bottom } : null;

        if (dragKind === 'seed') {
          const pl = plantRoofPlot(slotIdx, seedId);
          if (pl) {
            toast(`${pl.icon} ${plotMeta.label}에 ${pl.ko}을(를) 심었어요!`);
            ctx.selectedRoofSlot = null;
            rerender();
            spawnStageFx('harvest', fxPos);
          }
        } else if (dragKind === 'water') {
          const res = waterRoofPlot(slotIdx);
          if (res.ok) {
            playWaterSound();
            rerender();
            spawnStageFx('water', fxPos);
          } else if (res.reason === 'no_water') {
            toast('물방울이 없어요. 건강방·마음방 체크로 모아보세요!');
          } else if (res.reason === 'empty') {
            toast('빈 화분이에요! 먼저 씨앗을 끌어 심어보세요.');
          } else if (res.reason === 'max') {
            toast('이미 다 자랐어요! 화분을 톡 눌러 수확(+20✦)해 보세요!');
          }
        }
      };

      pill.addEventListener('pointermove', onMove);
      pill.addEventListener('pointerup', onEnd);
      pill.addEventListener('pointercancel', onEnd);
    });
  });
}

// 실내 방은 드래그 대신 가벼운 터치 교감만 연결 (옥상 드래그는 그대로 유지)
export function bindDecorDrag(root, ctx, rerender, toast) {
  bindRoofDrag(root, ctx, rerender, toast);

  const stage = root.querySelector('.iso-stage[data-stage-floor]');
  if (!stage) return;
  const fid = stage.dataset.stageFloor;
  const room = getRoom(fid);

  stage.addEventListener('click', (e) => {
    const el = e.target.closest('.free-obj[data-obj-id]');
    if (!el) return;
    const obj = room.placed.find((o) => o.id === el.dataset.objId);
    if (!obj) return;

    if (obj.kind === 'pet') {
      const p = petTypeObj(obj.itemId);
      playDing();
      toast(`${p.icon} ${p.ko}: "${p.msg}"`);
    } else if (obj.kind === 'plant') {
      const pl = store.decor.plants[fid] || { type: obj.itemId || 'monstera', water: 0 };
      const pt = plantTypeObj(pl.type);
      const st = getPlantStage(pl.water);
      toast(`🪴 ${pt.ko} · ${st.ko} 단계 (${pl.water}💧)`);
    } else {
      const meta = getObjMeta(obj, fid);
      toast(`${meta.icon} ${meta.name}`);
    }
  });
}

export function handleDecorAction(e, ctx, rerender, toast) {
  const t = e.target.closest('[data-roof-slot],[data-plant-roof],[data-water-roof-slot],[data-clear-roof-slot],[data-close-roof-picker],[data-cycle-drag-seed],[data-decor-floor],[data-toggle-decor-help],[data-toggle-plant-panel],[data-open-shop],[data-water-plant],[data-feed-birds],[data-toggle-bgmode]');
  if (!t) return false;

  if (t.dataset.cycleDragSeed) {
    const idx = ROOF_PLANTS.findIndex((p) => p.id === (ctx.dragSeedId || 'tulip'));
    const next = ROOF_PLANTS[(idx + 1) % ROOF_PLANTS.length];
    ctx.dragSeedId = next.id;
    toast(`${next.icon} ${next.ko} 씨앗을 들었어요! 화분으로 끌어 심어보세요.`);
    rerender(); return true;
  }

  if (t.dataset.roofSlot !== undefined) {
    const idx = Number(t.dataset.roofSlot);
    const rf = store.decor.rooftop || {};
    const slot = rf.plots?.[idx];
    if (slot && slot.growth >= 3) {
      const pMeta = ROOF_PLOTS[idx];
      harvestRoofPlot(idx);
      ctx.selectedRoofSlot = null;
      rerender();
      spawnStageFx('harvest', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null);
      return true;
    }
    ctx.selectedRoofSlot = ctx.selectedRoofSlot === idx ? null : idx;
    rerender(); return true;
  }
  if (t.dataset.plantRoof) {
    const [sIdx, plantId] = t.dataset.plantRoof.split(':');
    const idx = Number(sIdx);
    const pMeta = ROOF_PLOTS[idx];
    const pl = plantRoofPlot(idx, plantId);
    ctx.dragSeedId = plantId;
    if (pl) toast(`${pl.icon} ${pl.ko}을(를) 심었어요! 물을 주며 키워보세요.`);
    ctx.selectedRoofSlot = null;
    rerender();
    spawnStageFx('harvest', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null);
    return true;
  }
  if (t.dataset.waterRoofSlot !== undefined) {
    const idx = Number(t.dataset.waterRoofSlot);
    const pMeta = ROOF_PLOTS[idx];
    const res = waterRoofPlot(idx);
    if (res.ok) {
      playWaterSound();
      rerender();
      spawnStageFx('water', pMeta ? { x: pMeta.left, y: 100 - pMeta.bottom } : null);
    } else if (res.reason === 'no_water') {
      toast('물방울이 없어요. 건강방·마음방 체크로 모아보세요!');
    } else if (res.reason === 'max') {
      toast('이미 다 자랐어요! 화분을 톡 눌러 수확해 보세요!');
    }
    return true;
  }
  if (t.dataset.clearRoofSlot !== undefined) {
    clearRoofPlot(Number(t.dataset.clearRoofSlot));
    ctx.selectedRoofSlot = null;
    toast('화분을 비웠어요.');
    rerender(); return true;
  }
  if (t.dataset.closeRoofPicker) { ctx.selectedRoofSlot = null; rerender(); return true; }

  if (t.dataset.decorFloor) { ctx.decorFloor = t.dataset.decorFloor; rerender(); return true; }
  if (t.dataset.toggleDecorHelp) { ctx.showDecorHelp = !ctx.showDecorHelp; rerender(); return true; }
  if (t.dataset.togglePlantPanel) { ctx.showPlantPanel = !ctx.showPlantPanel; rerender(); return true; }
  if (t.dataset.openShop) { openShopModal(ctx, t.dataset.openShop, rerender, toast); return true; }

  if (t.dataset.toggleBgmode) {
    const fid = t.dataset.toggleBgmode;
    const room = getRoom(fid);
    const hasAlt = Boolean(FLOOR_MAP[fid]?.altRoomImg);
    if (room.bgMode === 'wide' || !room.bgMode) room.bgMode = 'hero';
    else if (room.bgMode === 'hero' && hasAlt) room.bgMode = 'alt';
    else room.bgMode = 'wide';
    saveConfig({ immediate: true }); rerender(); return true;
  }

  if (t.dataset.waterPlant) {
    const res = waterPlant(t.dataset.waterPlant);
    if (!res) toast('물방울이 없어요. 건강방·마음방 체크로 모아보세요!');
    else if (res !== 'empty' && res !== 'ready') {
      playWaterSound();
      rerender();
      spawnStageFx('water');
    }
    return true;
  }

  if (t.dataset.feedBirds) {
    if (!feedRoofBirds()) toast('씨앗이 없어요. 살림·아이·알뜰·공부·취미방 습관을 체크해 보세요!');
    else { playBirdSound(); rerender(); spawnStageFx('bird'); }
    return true;
  }

  return false;
}
