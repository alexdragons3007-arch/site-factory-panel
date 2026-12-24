import JSZip from 'jszip';
import { generateFactoryFiles } from '../modules/generator.js';
import { normalizeSlug } from '../utils/slug.js';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} Б`;
  return `${(bytes / 1024).toFixed(1)} КБ`;
}

function folderName(path) {
  const separator = path.lastIndexOf('/');
  return separator === -1 ? 'корень' : path.slice(0, separator);
}

function renderModal(files) {
  const entries = Object.entries(files).map(([path, content]) => ({
    path,
    content,
    size: new TextEncoder().encode(content).length,
  }));
  const initialFile = entries.find((entry) => entry.path === 'START_PROMPT.txt') || entries[0];
  return `
    <div class="modal-layer export-modal-layer" data-export-layer hidden>
      <section class="export-modal" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
        <header class="export-header">
          <div><p class="eyebrow">Локальная сборка пакета</p><h2 id="export-modal-title">Предпросмотр и ZIP</h2></div>
          <button class="modal-close" type="button" data-export-close aria-label="Закрыть">×</button>
        </header>
        <div class="export-body">
          <nav class="export-file-list" aria-label="Сгенерированные файлы">
            ${entries.map((entry, index) => `
              <button type="button" class="export-file ${entry === initialFile ? 'selected' : ''}" data-file-index="${index}" aria-pressed="${entry === initialFile}">
                <span class="export-file-main"><span class="folder-badge">${folderName(entry.path)}</span><code>${entry.path}</code></span>
                <span class="file-size">${formatBytes(entry.size)}</span>
              </button>`).join('')}
          </nav>
          <section class="export-preview" aria-label="Предпросмотр файла">
            <div class="export-preview-heading"><span data-preview-path></span><span data-preview-size></span></div>
            <pre><code data-preview-content></code></pre>
          </section>
        </div>
        <footer class="export-footer">
          <p>Распакуйте ZIP в новую копию репозитория <code>site-factory-core</code> на GitHub, затем скопируйте <code>START_PROMPT.txt</code> в Copilot в Codespaces.</p>
          <div class="export-actions">
            <button type="button" class="export-copy-prompt" data-copy-prompt>Скопировать START_PROMPT.txt</button>
            <button type="button" class="export-copy-file" data-copy-file>Скопировать файл</button>
            <button type="button" class="export-download" data-download-zip>Скачать ZIP-пакет</button>
          </div>
        </footer>
      </section>
    </div>`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountExportModal(container, store, toast) {
  let layer;
  let files = {};
  let selectedPath = '';

  function showFile(path) {
    const content = files[path];
    if (content === undefined || !layer) return;
    selectedPath = path;
    const entry = layer.querySelector(`[data-file-index="${Object.keys(files).indexOf(path)}"]`);
    layer.querySelectorAll('.export-file').forEach((button) => {
      const selected = button === entry;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    layer.querySelector('[data-preview-path]').textContent = path;
    layer.querySelector('[data-preview-size]').textContent = formatBytes(new TextEncoder().encode(content).length);
    layer.querySelector('[data-preview-content]').textContent = content;
  }

  function open() {
    close();
    files = generateFactoryFiles(store.getState());
    container.insertAdjacentHTML('beforeend', renderModal(files));
    layer = container.querySelector('[data-export-layer]');
    layer.hidden = false;
    const first = Object.keys(files).find((path) => path === 'START_PROMPT.txt') || Object.keys(files)[0];
    showFile(first);
    layer.querySelector('[data-export-close]').focus();
  }

  function close() {
    layer?.remove();
    layer = null;
  }

  async function copy(path, message) {
    try {
      await navigator.clipboard.writeText(files[path]);
      toast.show(message, 'success');
    } catch (error) {
      console.error(`Не удалось скопировать ${path} в буфер обмена.`, error);
      toast.show('Не удалось скопировать текст. Проверьте разрешение браузера на буфер обмена.', 'error');
    }
  }

  container.addEventListener('click', async (event) => {
    if (event.target.closest('[data-open-export]')) {
      open();
      return;
    }
    if (!layer) return;
    if (event.target === layer || event.target.closest('[data-export-close]')) {
      close();
      return;
    }
    const fileButton = event.target.closest('[data-file-index]');
    if (fileButton) {
      const path = Object.keys(files)[Number(fileButton.dataset.fileIndex)];
      showFile(path);
      return;
    }
    if (event.target.closest('[data-copy-file]')) {
      await copy(selectedPath, `Файл ${selectedPath} скопирован.`);
      return;
    }
    if (event.target.closest('[data-copy-prompt]')) {
      await copy('START_PROMPT.txt', 'START_PROMPT.txt скопирован.');
      return;
    }
    const downloadButton = event.target.closest('[data-download-zip]');
    if (!downloadButton) return;
    downloadButton.disabled = true;
    downloadButton.textContent = 'Сборка ZIP…';
    try {
      const zip = new JSZip();
      Object.entries(files).forEach(([path, content]) => zip.file(path, content));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      const currentState = store.getState();
      const slug = currentState.cartridge.mode === 'custom'
        ? (normalizeSlug(currentState.cartridge.slug) || 'custom-cartridge')
        : 'universal';
      downloadBlob(blob, `site-factory-pack-${slug}.zip`);
      toast.show('ZIP-пакет собран и скачан на устройство.', 'success');
    } catch (error) {
      console.error('Не удалось собрать ZIP-пакет Site Factory.', error);
      toast.show('Не удалось собрать ZIP-пакет. Попробуйте ещё раз.', 'error');
    } finally {
      downloadButton.disabled = false;
      downloadButton.textContent = 'Скачать ZIP-пакет';
    }
  });

  container.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && layer) close();
  });
  return { open, close };
}
