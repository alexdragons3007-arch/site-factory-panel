const engineOptions = [
  ['copilot', 'Copilot · бесплатно', '0 ₽'],
  ['roo', 'Roo Code', ''],
  ['both', 'Оба', ''],
];

function render(state) {
  const activeCount = state.nodes.filter((node) => node.active && node.type === 'agent').length;
  return `
    <div class="panel-heading">
      <div>
        <p class="eyebrow">Рабочее пространство</p>
        <h2>Параметры фабрики</h2>
      </div>
      <span class="icon-badge" aria-hidden="true">⌘</span>
    </div>
    <section class="sidebar-section">
      <div class="section-title-row"><h3>Целевой движок</h3><span class="status-dot"></span></div>
      <div class="engine-switch" role="group" aria-label="Целевой движок">
        ${engineOptions.map(([id, label, price]) => `
          <button class="engine-option ${state.engineTarget === id ? 'selected' : ''}" data-engine="${id}" aria-pressed="${state.engineTarget === id}">
            <span>${label}</span>${price ? `<small>${price}</small>` : ''}
          </button>`).join('')}
      </div>
      <p class="subtle-copy">Выберите среду запуска для текущей схемы.</p>
    </section>
    <section class="sidebar-section presets-section">
      <div class="section-title-row"><h3>Пресеты фабрики</h3><span class="count-pill">${Object.values(state.presets).filter(Boolean).length} / 4</span></div>
      ${[
        ['rf-autonomous', 'Автономная сборка для РФ', 'Только локальные ресурсы и системные шрифты.'],
        ['no-forms-152fz', 'Без сбора данных в формах', 'Формы не собирают персональные данные.'],
        ['industrial-dark', 'Индустриальная тёмная тема', 'Тёмная тема без изменения ограничений.'],
        ['fast-redesign', 'Быстрый редизайн', 'Только Visual-FX и QA-DevOps.'],
      ].map(([id, label, description]) => `
        <label class="preset-row" title="${description}">
          <span class="preset-copy"><span class="preset-name">${label}</span><span class="preset-description">${description}</span></span>
          <input type="checkbox" class="switch-input" data-preset="${id}" ${state.presets[id] ? 'checked' : ''} aria-label="${label}" />
          <span class="switch"></span>
        </label>`).join('')}
    </section>
    <section class="sidebar-section factory-status">
      <div class="section-title-row"><h3>Состояние цехов</h3><span class="count-pill">${activeCount} / 6</span></div>
      <div class="factory-meter"><span style="width:${(activeCount / 6) * 100}%"></span></div>
      <p class="subtle-copy">${activeCount === 6 ? 'Все этапы сборки доступны.' : `Активно этапов сборки: ${activeCount}.`}</p>
    </section>
    <section class="sidebar-section legend-section">
      <div class="section-title-row"><h3>Легенда связей</h3></div>
      <button class="context-toggle" data-action="contexts" aria-pressed="${state.showContextEdges}">
        <span class="legend-line context-line"></span>
        <span>Линии контекста</span>
        <span class="mini-switch ${state.showContextEdges ? 'on' : ''}"></span>
      </button>
      <div class="legend-row"><span class="legend-line handoff-line"></span><span>Передача этапа</span></div>
      <div class="legend-row"><span class="legend-line loop-line"></span><span>Возврат с ошибками</span></div>
      <div class="legend-row"><span class="legend-line complete-line"></span><span>Готово / подтверждено</span></div>
    </section>
    <div class="sidebar-footer"><span class="footer-led"></span>Автономный режим активен</div>
  `;
}

export function mountSidebar(container, store) {
  function update(state) {
    container.innerHTML = render(state);
  }
  container.addEventListener('click', (event) => {
    const engine = event.target.closest('[data-engine]');
    if (engine) store.setEngineTarget(engine.dataset.engine);
    if (event.target.closest('[data-action="contexts"]')) store.toggleContextEdges();
  });
  container.addEventListener('change', (event) => {
    const preset = event.target.closest('[data-preset]');
    if (preset) store.togglePreset(preset.dataset.preset);
  });
  return store.subscribe(update);
}
