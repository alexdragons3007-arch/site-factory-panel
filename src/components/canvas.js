const SCENE_WIDTH = 1080;
const SCENE_HEIGHT = 650;
const NODE_WIDTH = 260;
const NODE_HEIGHT = 164;

const nodePresentation = {
  node_cartridge: { step: '◇', description: 'Контекст отрасли для всех этапов' },
  node_orchestrator: { step: '1', label: 'Оркестратор', description: 'Разбирает ТЗ и план' },
  node_strategist: { step: '2', label: 'Смысловик', description: 'Пишет тексты без воды' },
  node_art_director: { step: '3', label: 'Арт-директор', description: 'Делает дизайн-систему' },
  node_frontend: { step: '4', label: 'Frontend-сборщик', description: 'Собирает код и config.js' },
  node_visual_fx: { step: '5', label: 'Visual-FX', description: 'Полирует 3D и SVG' },
  node_qa_devops: { step: '6', label: 'QA & DevOps', description: 'Проверяет сборку и РФ-автономность' },
};

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function nodeMarkup(node) {
  const presentation = nodePresentation[node.id] || { step: '', description: '' };
  const label = presentation.label || node.label;
  return `
    <article class="factory-node ${node.active ? '' : 'is-disabled'}" data-node="${escapeHtml(node.id)}" style="--node-accent:${escapeHtml(node.ui.accent)};transform:translate(${node.x}px,${node.y}px)" tabindex="0" aria-label="${escapeHtml(label)}">
      <span class="node-port input-port" aria-hidden="true"></span>
      <span class="node-port output-port" aria-hidden="true"></span>
      <div class="node-accent-bar"></div>
      <div class="node-card-content">
        <div class="node-card-top">
          <span class="node-step">${escapeHtml(presentation.step)}</span>
          <button type="button" class="node-toggle ${node.active ? 'on' : ''}" data-toggle-node="${node.id}" aria-pressed="${node.active}" aria-label="${node.active ? 'Выключить' : 'Включить'} узел"></button>
        </div>
        <h3>${escapeHtml(label)}</h3>
        <p>${escapeHtml(presentation.description)}</p>
      </div>
    </article>`;
}

function pathFor(edge, source, target) {
  const isNextRow = target.y > source.y;
  const startX = source.x + (isNextRow ? NODE_WIDTH / 2 : NODE_WIDTH);
  const startY = source.y + (isNextRow ? NODE_HEIGHT : NODE_HEIGHT / 2);
  const endX = target.x + (isNextRow ? NODE_WIDTH / 2 : 0);
  const endY = target.y + (isNextRow ? 0 : NODE_HEIGHT / 2);
  const direction = endX >= startX ? 1 : -1;
  const curve = Math.min(Math.max(20, Math.abs(endX - startX) * 0.42), Math.abs(endX - startX) / 2);
  const controlOne = startX + curve * direction;
  const controlTwo = endX - curve * direction;
  return `M ${startX} ${startY} C ${controlOne} ${startY}, ${controlTwo} ${endY}, ${endX} ${endY}`;
}

function edgeMarkup(state) {
  const byId = new Map(state.nodes.map((node) => [node.id, node]));
  return state.edges.map((edge) => {
    if (edge.type === 'context-inject' && !state.showContextEdges) return '';
    if (edge.type !== 'handoff' && edge.type !== 'context-inject') return '';
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) return '';
    const disabled = !source.active || !target.active;
    const title = escapeHtml(`${edge.artifact}${edge.condition ? ` · ${edge.condition}` : ''}`);
    return `<path class="edge edge-${edge.type} ${disabled ? 'edge-disabled' : ''}" d="${pathFor(edge, source, target)}" ${edge.type === 'handoff' || edge.type === 'complete' ? 'marker-end="url(#arrow-head)"' : ''}><title>${title}</title></path>`;
  }).join('');
}

export function mountCanvas(container, store) {
  container.innerHTML = `
    <div class="canvas-viewport" aria-label="Холст схемы сборки">
      <div class="canvas-grid" aria-hidden="true"></div>
      <div class="graph-scene">
        <svg class="edge-layer" width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}" viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}" aria-hidden="true">
          <defs>
            <marker id="arrow-head" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z" fill="#6d7a8e"></path></marker>
          </defs>
          <g class="edge-group"></g>
        </svg>
        <div class="node-layer"></div>
      </div>
      <div class="canvas-hint"><span class="hint-key">ЛКМ</span> перетащить узел <span class="hint-separator">·</span><span class="hint-key">Колесо</span> масштаб</div>
      <div class="canvas-status"><span class="status-dot"></span><span>Граф синхронизирован</span><span class="status-separator"></span><span class="zoom-value">100%</span></div>
    </div>`;

  const viewportElement = container.querySelector('.canvas-viewport');
  const sceneElement = container.querySelector('.graph-scene');
  const nodeLayer = container.querySelector('.node-layer');
  const edgeGroup = container.querySelector('.edge-group');
  const zoomValue = container.querySelector('.zoom-value');
  let drag = null;
  let pan = null;
  let lastState;

  function update(state) {
    const existing = new Map([...nodeLayer.querySelectorAll('[data-node]')].map((node) => [node.dataset.node, node]));
    const currentIds = new Set(state.nodes.map((node) => node.id));
    existing.forEach((element, id) => {
      if (!currentIds.has(id)) element.remove();
    });
    state.nodes.forEach((node) => {
      if (!existing.has(node.id)) nodeLayer.insertAdjacentHTML('beforeend', nodeMarkup(node));
      const element = nodeLayer.querySelector(`[data-node="${node.id}"]`);
      element.style.transform = `translate(${node.x}px, ${node.y}px)`;
      element.style.setProperty('--node-accent', node.ui.accent);
      const cartridge = node.id === 'node_cartridge' ? state.cartridge : null;
      const customCartridge = cartridge?.mode === 'custom';
      const presentation = nodePresentation[node.id] || { step: '', label: node.label, description: '' };
      const label = customCartridge && cartridge.title ? cartridge.title : presentation.label || node.label;
      element.setAttribute('aria-label', `${label}. ${presentation.description}`);
      element.querySelector('.node-step').textContent = presentation.step;
      element.querySelector('.node-card-content h3').textContent = label;
      element.querySelector('.node-card-content p').textContent = presentation.description;
      element.classList.toggle('is-disabled', !node.active);
      element.classList.toggle('is-selected', state.selectedNode === node.id);
      const toggle = element.querySelector('.node-toggle');
      toggle.classList.toggle('on', node.active);
      toggle.setAttribute('aria-pressed', String(node.active));
      toggle.setAttribute('aria-label', `${node.active ? 'Выключить' : 'Включить'} узел`);
    });
    edgeGroup.innerHTML = edgeMarkup(state);
    const { scale, x, y } = state.viewport;
    sceneElement.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    zoomValue.textContent = `${Math.round(scale * 100)}%`;
  }

  function fitGraph({ persist = true } = {}) {
    const state = store.getState();
    const bounds = viewportElement.getBoundingClientRect();
    const minX = Math.min(...state.nodes.map((node) => node.x));
    const minY = Math.min(...state.nodes.map((node) => node.y));
    const maxX = Math.max(...state.nodes.map((node) => node.x + NODE_WIDTH));
    const maxY = Math.max(...state.nodes.map((node) => node.y + NODE_HEIGHT));
    const padding = 44;
    const scale = Math.min((bounds.width - padding * 2) / (maxX - minX), (bounds.height - padding * 2) / (maxY - minY), 1);
    store.setViewport({
      scale,
      x: (bounds.width - (maxX - minX) * scale) / 2 - minX * scale,
      y: (bounds.height - (maxY - minY) * scale) / 2 - minY * scale,
    }, { persist });
  }

  function zoomBy(factor) {
    const state = store.getState();
    const bounds = viewportElement.getBoundingClientRect();
    const centerX = bounds.width / 2;
    const centerY = bounds.height / 2;
    const scale = Math.min(1.7, Math.max(0.25, state.viewport.scale * factor));
    const ratio = scale / state.viewport.scale;
    store.setViewport({
      scale,
      x: centerX - (centerX - state.viewport.x) * ratio,
      y: centerY - (centerY - state.viewport.y) * ratio,
    });
  }

  function resetView() {
    store.setViewport({ scale: 1, x: 0, y: 0 });
  }

  nodeLayer.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.node-toggle') || event.button !== 0) return;
    const card = event.target.closest('[data-node]');
    if (!card) return;
    const node = store.getState().nodes.find((item) => item.id === card.dataset.node);
    if (!node) return;
    store.selectNode(node.id);
    drag = {
      id: node.id,
      pointerId: event.pointerId,
      offsetX: event.clientX,
      offsetY: event.clientY,
      startX: node.x,
      startY: node.y,
    };
    card.setPointerCapture(event.pointerId);
  });
  nodeLayer.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const scale = store.getState().viewport.scale;
    store.moveNode(drag.id, drag.startX + (event.clientX - drag.offsetX) / scale, drag.startY + (event.clientY - drag.offsetY) / scale);
  });
  nodeLayer.addEventListener('pointerup', (event) => {
    if (drag?.pointerId === event.pointerId) drag = null;
  });
  nodeLayer.addEventListener('pointercancel', () => { drag = null; });
  nodeLayer.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-toggle-node]');
    if (toggle) {
      event.stopPropagation();
      store.toggleNode(toggle.dataset.toggleNode);
    }
  });
  nodeLayer.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-node]')) {
      event.preventDefault();
      store.selectNode(event.target.dataset.node);
    }
  });

  viewportElement.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('.factory-node')) return;
    pan = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewX: store.getState().viewport.x, viewY: store.getState().viewport.y };
    viewportElement.classList.add('is-panning');
    viewportElement.setPointerCapture(event.pointerId);
  });
  viewportElement.addEventListener('pointermove', (event) => {
    if (!pan || pan.pointerId !== event.pointerId) return;
    store.setViewport({ x: pan.viewX + event.clientX - pan.startX, y: pan.viewY + event.clientY - pan.startY });
  });
  viewportElement.addEventListener('pointerup', (event) => {
    if (pan?.pointerId === event.pointerId) {
      pan = null;
      viewportElement.classList.remove('is-panning');
    }
  });
  viewportElement.addEventListener('pointercancel', () => {
    pan = null;
    viewportElement.classList.remove('is-panning');
  });
  viewportElement.addEventListener('wheel', (event) => {
    event.preventDefault();
    const state = store.getState();
    const rect = viewportElement.getBoundingClientRect();
    const cursorX = event.clientX - rect.left;
    const cursorY = event.clientY - rect.top;
    const scale = Math.min(1.7, Math.max(0.25, state.viewport.scale * (event.deltaY < 0 ? 1.08 : 0.92)));
    const ratio = scale / state.viewport.scale;
    store.setViewport({
      scale,
      x: cursorX - (cursorX - state.viewport.x) * ratio,
      y: cursorY - (cursorY - state.viewport.y) * ratio,
    });
  }, { passive: false });

  const unsubscribe = store.subscribe(update);
  requestAnimationFrame(fitGraph);
  const resizeObserver = new ResizeObserver(fitGraph);
  resizeObserver.observe(viewportElement);

  return {
    zoomIn: () => zoomBy(1.15),
    zoomOut: () => zoomBy(1 / 1.15),
    fit: fitGraph,
    reset: resetView,
    destroy: () => {
      unsubscribe();
      resizeObserver.disconnect();
    },
  };
}
