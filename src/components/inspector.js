function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function renderList(title, values = []) {
  return `
    <section class="inspector-section">
      <div class="inspector-section-title"><h3>${title}</h3><span>${values.length}</span></div>
      ${values.length
        ? `<ul class="file-list">${values.map((value) => `<li><span class="file-icon">›</span><code>${escapeHtml(value)}</code></li>`).join('')}</ul>`
        : '<p class="empty-list">Нет файлов</p>'}
    </section>`;
}

function render(state) {
  const node = state.nodes.find((item) => item.id === state.selectedNode);
  if (!node) return '<div class="inspector-empty">Выберите узел на холсте</div>';
  const active = node.active;
  const isCartridge = node.id === 'node_cartridge';
  const cartridge = state.cartridge;
  const cartridgeName = cartridge.mode === 'custom' ? cartridge.title || 'Свой картридж' : 'Универсальный режим';
  const cartridgeSlug = cartridge.mode === 'custom' && cartridge.slug ? cartridge.slug : 'NONE';
  const nodeTitle = isCartridge
    ? cartridge.mode === 'custom' ? cartridge.title || 'Свой картридж' : 'Универсальный режим'
    : node.label;
  const nodeSubtitle = isCartridge
    ? cartridge.mode === 'custom' ? `slug: ${cartridgeSlug}` : 'ACTIVE.md · NONE'
    : node.slug;
  return `
    <div class="panel-heading inspector-heading">
      <div><p class="eyebrow">Инспектор узла</p><h2>Параметры этапа</h2></div>
      <button type="button" class="icon-button inspector-close" data-close-inspector aria-label="Закрыть инспектор">×</button>
    </div>
    <div class="selected-node-card" style="--node-accent:${node.ui.accent}">
      <div class="selected-node-top"><span class="node-type-chip">${node.type === 'context' ? 'КОНТЕКСТ' : 'АГЕНТ'}</span><span class="selected-indicator ${active ? 'active' : ''}"></span></div>
      <h3>${escapeHtml(nodeTitle)}</h3>
      <p class="node-slug">${escapeHtml(nodeSubtitle)}</p>
      <div class="node-status-line"><span class="status-dot ${active ? '' : 'off'}"></span>${active ? (isCartridge ? escapeHtml(cartridgeName) : 'Узел активен') : 'Узел выключен'}</div>
    </div>
    <label class="inspector-toggle-row">
      <span><strong>Узел включён</strong><small>Участвует в графе сборки</small></span>
      <input type="checkbox" class="switch-input" data-node-toggle="${node.id}" ${active ? 'checked' : ''} aria-label="Узел включён" />
      <span class="switch"></span>
    </label>
    <section class="inspector-section meta-section">
      <h3>Конфигурация</h3>
      <div class="meta-field"><span>Путь правил</span><code>${escapeHtml(node.rulesPath)}</code></div>
      ${node.permissions ? `<div class="meta-field"><span>Доступные инструменты</span><code>${node.permissions.tools.map(escapeHtml).join(' · ')}</code></div><div class="meta-field"><span>Фильтр файлов</span><code class="regex-value">${escapeHtml(node.permissions.fileRegex)}</code></div>` : `<div class="meta-field"><span>Источник данных</span><code>${escapeHtml(node.sourcePath)}</code></div>`}
    </section>
    ${renderList('Входные файлы', node.io.reads)}
    ${renderList('Выходные файлы', node.io.writes)}
    ${isCartridge ? `
      <section class="cartridge-status">
        <div class="cartridge-status-head"><span class="cartridge-icon">◇</span><div><h3>Статус картриджа</h3><p>Источник отраслевого контекста</p></div></div>
        <div class="cartridge-mount"><span class="status-dot ${cartridge.mode === 'custom' ? '' : 'off'}"></span><code>${cartridge.mode === 'custom' ? `.context/${escapeHtml(cartridge.slug || '<slug>')}.md` : `${escapeHtml(node.sourcePath)} → NONE`}</code></div>
        <p class="cartridge-empty">${cartridge.mode === 'custom' ? escapeHtml(cartridgeName) + ` · ${escapeHtml(cartridgeSlug)}` : 'Активный картридж не подключён.'}</p>
        <button class="stub-button" data-action="cartridge-editor">Редактор картриджа <b>→</b></button>
      </section>` : ''}
  `;
}

export function mountInspector(container, store) {
  container.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-inspector]')) store.closeInspector();
  });
  container.addEventListener('change', (event) => {
    const toggle = event.target.closest('[data-node-toggle]');
    if (toggle) store.toggleNode(toggle.dataset.nodeToggle);
  });
  container.addEventListener('click', (event) => {
    if (event.target.closest('[data-action="cartridge-editor"]')) {
      container.dispatchEvent(new CustomEvent('open-cartridge-editor', { bubbles: true }));
    }
  });
  return store.subscribe((state) => {
    container.innerHTML = render(state);
    container.classList.toggle('is-open', state.inspectorOpen);
  });
}
