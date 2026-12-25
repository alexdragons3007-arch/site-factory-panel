import './styles.css';
import { store } from './state/store.js';
import { mountCanvas } from './components/canvas.js';
import { mountSidebar } from './components/sidebar.js';
import { mountInspector } from './components/inspector.js';
import { mountCartridgeModal } from './components/cartridgeModal.js';
import { mountToast } from './components/toast.js';
import { mountImporter } from './modules/importer.js';
import { mountExportModal } from './components/exportModal.js';

const app = document.querySelector('#app');
app.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="./" aria-label="Пульт Site Factory">
        <span class="brand-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5 12 2l8 3.5v13L12 22l-8-3.5v-13Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m4.5 6 7.5 3.4L19.5 6M12 9.5V21M8 4l8 3.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></span>
        <span class="brand-copy"><strong>Пульт Site Factory</strong><small>ПАНЕЛЬ УПРАВЛЕНИЯ · V2.0</small></span>
      </a>
      <div class="header-divider"></div>
      <div class="header-workspace"><span class="workspace-icon">▦</span><span>site-factory-core</span><span class="workspace-badge">Локальный проект</span></div>
      <div class="topbar-spacer"></div>
      <div class="canvas-controls" aria-label="Управление холстом">
        <button class="toolbar-button" data-canvas-action="zoom-out" title="Уменьшить" aria-label="Уменьшить">−</button>
        <button class="toolbar-button" data-canvas-action="zoom-in" title="Увеличить" aria-label="Увеличить">+</button>
        <span class="toolbar-divider"></span>
        <button class="toolbar-button fit-button" data-canvas-action="fit"><span>⤢</span> Вписать граф</button>
        <button class="toolbar-button reset-button" data-canvas-action="reset"><span>↺</span> Сброс раскладки</button>
      </div>
      <div class="header-divider actions-divider"></div>
      <button class="action-button cartridge-button" data-open-cartridge><span>◇</span> Картридж и ТЗ</button>
      <span class="local-save-indicator" data-storage-status><span class="save-led"></span>Сохранено локально</span>
      <button class="action-button reset-project-button" data-reset-project title="Удалить локальные настройки и восстановить проект по умолчанию"><span>↺</span> Сбросить проект</button>
      <button class="action-button import-button"><span>↑</span> Импорт</button>
      <button class="action-button preview-button" data-open-export><span>⇩</span> Предпросмотр / ZIP</button>
      <button class="action-button help-button" data-open-help aria-label="Как пользоваться"><span aria-hidden="true">?</span><span class="help-label">Как пользоваться</span></button>
      <button class="avatar-button" aria-label="Пользователь">SF</button>
    </header>
    <div class="workspace">
      <aside class="sidebar panel" id="sidebar"></aside>
      <main class="canvas-area" id="canvas"></main>
      <aside class="inspector panel" id="inspector"></aside>
    </div>
    <div class="help-layer" data-help-layer hidden>
      <section class="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div class="help-dialog-heading">
          <div><p class="eyebrow">Краткая инструкция</p><h2 id="help-title">Как пользоваться пультом</h2></div>
          <button type="button" class="icon-button" data-close-help aria-label="Закрыть шпаргалку">×</button>
        </div>
        <ol class="help-steps">
          <li><span>1</span><p>Выберите нужные пресеты слева.</p></li>
          <li><span>2</span><p>Заполните «Картридж и ТЗ».</p></li>
          <li><span>3</span><p>Скачайте архив в «Предпросмотр / ZIP».</p></li>
          <li><span>4</span><p>Залейте файлы из ZIP в новый репозиторий из шаблона <code>site-factory-core</code> и вставьте <code>START_PROMPT.txt</code> в первый чат Copilot в Codespaces.</p></li>
        </ol>
      </section>
    </div>
    <div class="toast" role="status" aria-live="polite"></div>
  </div>`;

const canvas = mountCanvas(document.querySelector('#canvas'), store);
mountSidebar(document.querySelector('#sidebar'), store);
mountInspector(document.querySelector('#inspector'), store);
const appShell = document.querySelector('.app-shell');
const toast = mountToast(appShell.querySelector('.toast'));
const cartridgeModal = mountCartridgeModal(appShell, store, toast);
mountImporter({
  button: appShell.querySelector('.import-button'),
  container: appShell,
  store,
  toast,
});
mountExportModal(appShell, store, toast);

document.querySelector('.topbar').addEventListener('click', (event) => {
  if (event.target.closest('[data-open-help]')) {
    appShell.querySelector('[data-help-layer]').hidden = false;
    appShell.querySelector('[data-close-help]').focus();
    return;
  }
  const button = event.target.closest('[data-canvas-action]');
  if (button) {
    const actions = {
      'zoom-in': canvas.zoomIn,
      'zoom-out': canvas.zoomOut,
      fit: canvas.fit,
      reset: () => {
        store.resetLayout();
        canvas.fit();
      },
    };
    actions[button.dataset.canvasAction]?.();
    return;
  }
  if (event.target.closest('[data-reset-project]')) {
    if (!window.confirm('Сбросить проект к настройкам Site Factory v2.0 и удалить сохранённые данные на этом устройстве?')) return;
    const cleared = store.resetProject();
    canvas.fit({ persist: false });
    toast.show(
      cleared ? 'Проект сброшен. Локальные данные очищены.' : 'Проект сброшен в памяти, но localStorage очистить не удалось.',
      cleared ? 'success' : 'error',
    );
  }
});

appShell.addEventListener('open-cartridge-editor', () => {
  cartridgeModal.open();
});

appShell.addEventListener('click', (event) => {
  const helpLayer = appShell.querySelector('[data-help-layer]');
  if (event.target.closest('[data-close-help]') || event.target === helpLayer) helpLayer.hidden = true;
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') appShell.querySelector('[data-help-layer]').hidden = true;
});

let previouslyFailedStorage = false;
store.subscribe((state) => {
  const indicator = appShell.querySelector('[data-storage-status]');
  if (state.storageStatus === 'saving') {
    indicator.innerHTML = '<span class="save-led saving"></span>Сохранение…';
  } else if (state.storageStatus === 'error') {
    indicator.innerHTML = '<span class="save-led error"></span>Ошибка сохранения';
    if (!previouslyFailedStorage) toast.show('Не удалось сохранить данные в localStorage.', 'error');
  } else {
    indicator.innerHTML = '<span class="save-led"></span>Сохранено локально';
  }
  previouslyFailedStorage = state.storageStatus === 'error';
});
