import defaultManifest from '../data/defaultManifest.js';

const STORAGE_KEY = 'site-factory-panel-state-v2';
const UI_PREFERENCES_VERSION = 1;
const fastRedesignNodes = new Set(['node_cartridge', 'node_visual_fx', 'node_qa_devops']);
const legacyDefaultPositions = {
  node_cartridge: [90, 270],
  node_orchestrator: [300, 110],
  node_strategist: [510, 270],
  node_art_director: [720, 270],
  node_frontend: [930, 270],
  node_visual_fx: [1140, 270],
  node_qa_devops: [1350, 110],
};
const listeners = new Set();
let saveTimer;

export function createDefaultCartridge() {
  return {
    mode: 'universal',
    slug: '',
    title: '',
    region: 'RU',
    version: '2.0.0',
    tags: '',
    audience: '',
    terminology: '',
    pricing: '',
    trust: '',
    visualCodes: '',
    svgPreview: '',
    stopList: '',
    channels: ['Telegram', 'ВКонтакте', 'MAX', 'Телефон', 'Почта'],
    projectBrief: {
      niche: '',
      city: '',
      goal: '',
      wishes: '',
    },
  };
}

function createDefaultState() {
  return {
    nodes: defaultManifest.nodes.map((node) => ({
      ...structuredClone(node),
      active: true,
      x: node.ui.x,
      y: node.ui.y,
    })),
    edges: defaultManifest.edges.map((edge) => ({ ...edge })),
    presets: Object.fromEntries(defaultManifest.presets.map((preset) => [preset.id, preset.default])),
    selectedNode: 'node_orchestrator',
    inspectorOpen: false,
    uiPreferencesVersion: UI_PREFERENCES_VERSION,
    engineTarget: 'copilot',
    showContextEdges: false,
    viewport: { scale: 1, x: 0, y: 0 },
    cartridge: createDefaultCartridge(),
    storageStatus: 'saved',
    restored: false,
  };
}

function normalizeCartridge(saved) {
  const defaults = createDefaultCartridge();
  if (!saved || typeof saved !== 'object') return defaults;
  const brief = saved.projectBrief && typeof saved.projectBrief === 'object' ? saved.projectBrief : {};
  return {
    ...defaults,
    ...Object.fromEntries(['slug', 'title', 'region', 'version', 'tags', 'audience', 'terminology', 'pricing', 'trust', 'visualCodes', 'svgPreview', 'stopList']
      .filter((key) => typeof saved[key] === 'string')
      .map((key) => [key, saved[key]])),
    mode: saved.mode === 'custom' ? 'custom' : 'universal',
    channels: Array.isArray(saved.channels) ? saved.channels.filter((channel) => typeof channel === 'string') : defaults.channels,
    projectBrief: {
      niche: typeof brief.niche === 'string' ? brief.niche : '',
      city: typeof brief.city === 'string' ? brief.city : '',
      goal: typeof brief.goal === 'string' ? brief.goal : '',
      wishes: typeof brief.wishes === 'string' ? brief.wishes : '',
    },
  };
}

function migrateLegacyDefaultLayout(nodes) {
  if (nodes.length !== Object.keys(legacyDefaultPositions).length) return;
  const isLegacyLayout = nodes.every((node) => {
    const position = legacyDefaultPositions[node.id];
    return position && node.x === position[0] && node.y === position[1];
  });
  if (!isLegacyLayout) return;
  nodes.forEach((node) => {
    const position = defaultManifest.nodes.find((item) => item.id === node.id)?.ui;
    if (!position) return;
    node.x = position.x;
    node.y = position.y;
    node.ui.x = position.x;
    node.ui.y = position.y;
  });
}

function loadSavedState() {
  const initial = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.nodes) || !Array.isArray(saved.edges)) {
      console.warn('Локальные данные Site Factory повреждены; восстановлены настройки по умолчанию.');
      initial.storageStatus = 'error';
      return initial;
    }

    const restoredNodes = saved.nodes.map((node, index) => normalizeNode(node, index));
    if (restoredNodes.length && restoredNodes.every(Boolean)) {
      migrateLegacyDefaultLayout(restoredNodes);
      initial.nodes = restoredNodes;
    }
    initial.edges = saved.edges.filter((edge) => edge && typeof edge.source === 'string' && typeof edge.target === 'string');
    if (saved.presets && typeof saved.presets === 'object') {
      Object.keys(initial.presets).forEach((id) => {
        if (typeof saved.presets[id] === 'boolean') initial.presets[id] = saved.presets[id];
      });
    }
    initial.selectedNode = initial.nodes.some((node) => node.id === saved.selectedNode) ? saved.selectedNode : initial.selectedNode;
    initial.engineTarget = ['copilot', 'roo', 'both'].includes(saved.engineTarget) ? saved.engineTarget : initial.engineTarget;
    initial.showContextEdges = saved.uiPreferencesVersion >= UI_PREFERENCES_VERSION && typeof saved.showContextEdges === 'boolean'
      ? saved.showContextEdges
      : false;
    if (saved.viewport && Number.isFinite(saved.viewport.scale) && saved.viewport.scale > 0) {
      initial.viewport = {
        scale: saved.viewport.scale,
        x: Number.isFinite(saved.viewport.x) ? saved.viewport.x : 0,
        y: Number.isFinite(saved.viewport.y) ? saved.viewport.y : 0,
      };
    }
    initial.cartridge = normalizeCartridge(saved.cartridge);
    initial.restored = true;
    return initial;
  } catch (error) {
    console.error('Не удалось восстановить локальное состояние Site Factory.', error);
    initial.storageStatus = 'error';
    return initial;
  }
}

const state = loadSavedState();

function saveState() {
  saveTimer = undefined;
  try {
    const persisted = { ...state, storageStatus: undefined, restored: undefined };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    state.storageStatus = 'saved';
  } catch (error) {
    state.storageStatus = 'error';
    console.error('Не удалось сохранить состояние Site Factory в localStorage.', error);
  }
  listeners.forEach((listener) => listener(state));
}

function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = undefined;
  saveState();
}

if (typeof window !== 'undefined') window.addEventListener('pagehide', flushSave);

function notify({ persist = true } = {}) {
  if (persist) state.storageStatus = 'saving';
  listeners.forEach((listener) => listener(state));
  if (!persist) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 180);
}

function normalizeNode(node, index, active = true) {
  if (!node || typeof node.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(node.id) || typeof node.type !== 'string') return null;
  const x = Number.isFinite(node.x) ? node.x : Number.isFinite(node.ui?.x) ? node.ui.x : 90 + index * 210;
  const y = Number.isFinite(node.y) ? node.y : Number.isFinite(node.ui?.y) ? node.ui.y : 270;
  return {
    ...node,
    label: typeof node.label === 'string' ? node.label : node.id,
    slug: typeof node.slug === 'string' ? node.slug : node.id,
    active: typeof node.active === 'boolean' ? node.active : active,
    x,
    y,
    ui: {
      ...(node.ui || {}),
      x,
      y,
      accent: typeof node.ui?.accent === 'string' && /^#[\da-f]{3,8}$/i.test(node.ui.accent) ? node.ui.accent : '#64748b',
    },
    io: {
      reads: Array.isArray(node.io?.reads) ? node.io.reads : [],
      writes: Array.isArray(node.io?.writes) ? node.io.writes : [],
    },
    permissions: node.permissions && typeof node.permissions === 'object'
      ? {
          ...node.permissions,
          tools: Array.isArray(node.permissions.tools) ? node.permissions.tools : [],
          fileRegex: typeof node.permissions.fileRegex === 'string' ? node.permissions.fileRegex : '',
        }
      : undefined,
  };
}

export const store = {
  getState() {
    return state;
  },
  subscribe(listener) {
    listeners.add(listener);
    listener(state);
    return () => listeners.delete(listener);
  },
  setEngineTarget(target) {
    if (!['copilot', 'roo', 'both'].includes(target)) return;
    state.engineTarget = target;
    notify();
  },
  togglePreset(id) {
    if (!(id in state.presets)) return;
    state.presets[id] = !state.presets[id];
    if (id === 'fast-redesign') {
      state.nodes.forEach((node) => {
        node.active = state.presets[id] ? fastRedesignNodes.has(node.id) : true;
      });
    }
    notify();
  },
  activateAllWorkshops() {
    state.presets['fast-redesign'] = false;
    state.nodes.forEach((node) => {
      node.active = true;
    });
    notify();
  },
  toggleNode(id) {
    const node = state.nodes.find((item) => item.id === id);
    if (!node) return;
    node.active = !node.active;
    notify();
  },
  selectNode(id) {
    if (!state.nodes.some((node) => node.id === id)) return;
    state.selectedNode = id;
    state.inspectorOpen = true;
    notify();
  },
  closeInspector() {
    state.inspectorOpen = false;
    notify();
  },
  moveNode(id, x, y) {
    const node = state.nodes.find((item) => item.id === id);
    if (!node) return;
    node.x = Math.max(0, x);
    node.y = Math.max(0, y);
    node.ui.x = node.x;
    node.ui.y = node.y;
    notify();
  },
  setViewport(viewport, options) {
    state.viewport = { ...state.viewport, ...viewport };
    notify(options);
  },
  toggleContextEdges() {
    state.showContextEdges = !state.showContextEdges;
    notify();
  },
  updateCartridge(field, value) {
    if (field.startsWith('projectBrief.')) {
      const briefField = field.slice('projectBrief.'.length);
      if (!['niche', 'city', 'goal', 'wishes'].includes(briefField)) return;
      state.cartridge.projectBrief[briefField] = value;
    } else if (field === 'mode') {
      state.cartridge.mode = value === 'custom' ? 'custom' : 'universal';
    } else if (field === 'channels') {
      state.cartridge.channels = [...value];
    } else if (['slug', 'title', 'region', 'version', 'tags', 'audience', 'terminology', 'pricing', 'trust', 'visualCodes', 'svgPreview', 'stopList'].includes(field)) {
      state.cartridge[field] = value;
    } else {
      return;
    }
    notify();
  },
  replaceCartridge(cartridge) {
    state.cartridge = normalizeCartridge(cartridge);
    notify();
  },
  importManifest(manifest) {
    if (!Array.isArray(manifest?.nodes) || !Array.isArray(manifest?.edges)) {
      throw new Error('В JSON должны быть массивы nodes и edges.');
    }
    const nodes = manifest.nodes.map((node, index) => normalizeNode(node, index));
    if (nodes.length === 0 || nodes.some((node) => !node)) {
      throw new Error('В манифесте нет корректных узлов.');
    }
    const nodeIds = new Set(nodes.map((node) => node.id));
    if (nodeIds.size !== nodes.length) throw new Error('В манифесте обнаружены повторяющиеся идентификаторы узлов.');
    const edgeTypes = new Set(['context-inject', 'handoff', 'loop-back', 'complete']);
    const edges = manifest.edges.filter((edge) => edge
      && nodeIds.has(edge.source)
      && nodeIds.has(edge.target)
      && edgeTypes.has(edge.type)
      && typeof edge.artifact === 'string');
    if (edges.length !== manifest.edges.length) {
      throw new Error('Некоторые связи ссылаются на отсутствующие или некорректные узлы.');
    }
    const presetFlags = { ...createDefaultState().presets };
    if (Array.isArray(manifest.presets)) {
      manifest.presets.forEach((preset) => {
        if (preset && typeof preset.id === 'string' && preset.id in presetFlags && typeof preset.default === 'boolean') {
          presetFlags[preset.id] = preset.default;
        }
      });
    }
    if (presetFlags['fast-redesign']) {
      nodes.forEach((node) => {
        node.active = fastRedesignNodes.has(node.id);
      });
    }
    state.nodes = nodes;
    state.edges = edges.map((edge) => ({ ...edge }));
    state.presets = presetFlags;
    state.selectedNode = nodes.some((node) => node.id === state.selectedNode) ? state.selectedNode : nodes[0].id;
    if (manifest.engine === 'github-copilot') state.engineTarget = 'copilot';
    if (manifest.engine === 'roo-code') state.engineTarget = 'roo';
    state.viewport = { scale: 1, x: 0, y: 0 };
    notify();
  },
  resetLayout() {
    state.nodes.forEach((node) => {
      const source = defaultManifest.nodes.find((item) => item.id === node.id);
      if (!source) return;
      node.x = source.ui.x;
      node.y = source.ui.y;
      node.ui.x = source.ui.x;
      node.ui.y = source.ui.y;
    });
    state.viewport = { scale: 1, x: 0, y: 0 };
    notify();
  },
  resetProject() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    let cleared = true;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Не удалось очистить локальное состояние Site Factory.', error);
      cleared = false;
    }
    Object.assign(state, createDefaultState());
    if (!cleared) state.storageStatus = 'error';
    notify({ persist: false });
    return cleared;
  },
};
