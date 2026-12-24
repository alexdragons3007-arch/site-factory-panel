import { createDefaultCartridge } from '../state/store.js';
import { normalizeSlug } from '../utils/slug.js';

const sampleCartridge = {
  mode: 'custom',
  slug: 'electrician-rf',
  title: 'Электрик РФ',
  region: 'RU',
  version: '2.0.0',
  tags: 'электрик, электромонтаж, аварийный вызов, Россия',
  audience: 'Собственники квартир и домов, арендаторы, небольшие офисы и управляющие объектами. Частые боли: внезапное отключение электричества, искрение розетки, старый щиток, непонятная стоимость работ и опасение за сохранность отделки. Важно объяснять следующий шаг простыми словами и не обещать удалённо определить неисправность.',
  terminology: 'Писать «автоматический выключатель», «УЗО», «электрощит», «линия», «диагностика»; расшифровывать специальные термины. Работы описывать с учётом применимых требований ПУЭ и профильных норм, без заявлений о сертификации, если она не подтверждена. Формы запрашивают только необходимые контактные данные, показывают цель обработки и ссылку на политику; не собирать паспортные и платёжные данные (ориентир на требования 152-ФЗ, без обещания юридического соответствия).',
  pricing: 'Интерактивный предварительный расчёт: тип задачи, количество точек, срочность и необходимость выезда. Показывать диапазон или цену «от», отдельно обозначать материалы и диагностику. Итог подтвердить после осмотра; не включать автоматический заказ или оплату без согласования.',
  trust: 'Показывать реальные подтверждённые отзывы, фото выполненных работ только с разрешением, понятный порядок диагностики, этапы согласования сметы, гарантийные условия после их проверки, часы работы и доступные каналы связи. Не придумывать лицензии, стаж, рейтинги и число клиентов.',
  visualCodes: 'Индустриальная, но спокойная подача: графитовый фон, тёплый янтарный акцент, контрастные карточки, пиктограммы щита, кабеля и инструмента. Фото только локальные и реальные; не использовать стоковые изображения как доказательство выполненных работ. Для доступности — заметный фокус, читаемый контраст, без мигания.',
  svgPreview: '<svg viewBox="0 0 160 72"><rect x="1" y="1" width="158" height="70" rx="10" fill="#22252e" stroke="#444957"/><rect x="15" y="15" width="39" height="42" rx="5" fill="#32291e" stroke="#d99431"/><path d="M37 20 27 38h9l-5 14 14-21h-9l5-11Z" fill="#f3a45e"/><path d="M68 23h72M68 36h57M68 49h43" stroke="#a9afbb" stroke-width="4" stroke-linecap="round"/></svg>',
  stopList: 'Не обещать устранение неисправности без диагностики; не давать опасные пошаговые инструкции по работе под напряжением; не публиковать неподтверждённые цены, сроки, гарантии, лицензии и отзывы; не запугивать авариями; не использовать формулировки «абсолютно безопасно» и «соответствует всем нормам» без проверки; не собирать лишние персональные данные; не загружать удалённые шрифты, скрипты или изображения.',
  channels: ['Telegram', 'ВКонтакте', 'MAX', 'Телефон', 'Почта'],
  projectBrief: {
    niche: 'Услуги электрика и электромонтаж',
    city: 'Указать город перед запуском',
    goal: 'Получать обращения на диагностику и согласованный выезд мастера.',
    wishes: 'Сначала показать сценарии срочного обращения и обычной записи. Предварительный расчёт не должен выглядеть как окончательная смета.',
  },
};

const channelOptions = ['Telegram', 'ВКонтакте', 'MAX', 'Телефон', 'Почта'];
const fields = [
  ['audience', 'Аудитория и боли', 'Кому нужен сайт, задачи, опасения и частые вопросы.'],
  ['terminology', 'Терминология и нормативы', 'Термины, стандарты, ограничения и аккуратное упоминание 152-ФЗ.'],
  ['pricing', 'Прайс-логика и интерактив', 'Как объяснять цены, диапазоны и интерактивный расчёт.'],
  ['trust', 'Факторы доверия', 'Только подтверждаемые доказательства и условия.'],
  ['visualCodes', 'Визуальные коды', 'Палитра, графика, локальные медиа и указания для дизайн-этапов.'],
  ['stopList', 'Нишевый стоп-лист', 'Обещания, контент и действия, которых следует избегать.'],
];

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function renderSvgPreview(host, source) {
  host.replaceChildren();
  if (!source.trim()) {
    host.textContent = 'Предпросмотр SVG появится здесь.';
    return;
  }
  const document = new DOMParser().parseFromString(source, 'image/svg+xml');
  const sourceRoot = document.documentElement;
  if (sourceRoot.localName !== 'svg' || document.querySelector('parsererror')) {
    host.textContent = 'Проверьте синтаксис SVG.';
    return;
  }
  const allowedElements = new Set(['svg', 'g', 'path', 'rect', 'circle', 'line', 'polyline', 'polygon', 'ellipse']);
  const allowedAttributes = new Set(['viewBox', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'd', 'cx', 'cy', 'r', 'x', 'y', 'rx', 'ry', 'points', 'opacity', 'transform']);
  function serializeSafeElement(sourceElement) {
    if (!allowedElements.has(sourceElement.localName)) return '';
    const attributes = [];
    for (const attribute of sourceElement.attributes) {
      if (!allowedAttributes.has(attribute.name)) continue;
      const value = attribute.value;
      if (/url\s*\(|javascript:|https?:|data:/i.test(value) || !/^[#a-zA-Z0-9.,() \-+/%]*$/.test(value)) continue;
      attributes.push(`${attribute.name}="${value}"`);
    }
    const children = [...sourceElement.children].map(serializeSafeElement).join('');
    const name = sourceElement.localName;
    return `<${name}${attributes.length ? ` ${attributes.join(' ')}` : ''}>${children}</${name}>`;
  }
  host.innerHTML = serializeSafeElement(sourceRoot).replace('<svg', '<svg class="svg-preview-image"');
}

function renderForm(cartridge) {
  const value = (key) => escapeHtml(cartridge[key]);
  return `
    <div class="modal-layer" data-modal-layer hidden>
      <section class="cartridge-modal" role="dialog" aria-modal="true" aria-labelledby="cartridge-modal-title">
        <header class="modal-header">
          <div><p class="eyebrow">Настройка контекста проекта</p><h2 id="cartridge-modal-title">Картридж и ТЗ сайта</h2></div>
          <button class="modal-close" type="button" data-modal-close aria-label="Закрыть">×</button>
        </header>
        <div class="modal-actions">
          <div class="mode-switch" role="group" aria-label="Режим картриджа">
            <button type="button" data-mode="universal" class="${cartridge.mode === 'universal' ? 'selected' : ''}">Универсальный режим <small>(без картриджа)</small></button>
            <button type="button" data-mode="custom" class="${cartridge.mode === 'custom' ? 'selected' : ''}">Свой отраслевой картридж</button>
          </div>
          <div class="quick-actions">
            <button type="button" class="modal-quiet-button" data-clear-form>Очистить форму</button>
            <button type="button" class="modal-sample-button" data-load-sample>Загрузить пример: Электрик РФ <span>(electrician-rf)</span></button>
          </div>
        </div>
        <div class="modal-content">
          <section class="modal-section">
            <div class="modal-section-heading"><span class="modal-step">01</span><div><h3>Паспорт картриджа</h3><p>Имя файла будет .context/&lt;slug&gt;.md</p></div></div>
            <div class="form-grid form-grid-four">
              <label class="form-field"><span>Идентификатор <i>латиница, цифры, дефис</i></span><input data-field="slug" value="${value('slug')}" placeholder="electrician-rf" autocomplete="off" /></label>
              <label class="form-field"><span>Название</span><input data-field="title" value="${value('title')}" placeholder="Электрик РФ" /></label>
              <label class="form-field"><span>Регион</span><input data-field="region" value="${value('region')}" placeholder="RU" /></label>
              <label class="form-field"><span>Версия</span><input data-field="version" value="${value('version')}" placeholder="2.0.0" /></label>
              <label class="form-field field-wide"><span>Теги <i>через запятую</i></span><input data-field="tags" value="${value('tags')}" placeholder="услуги, регион, ниша" /></label>
            </div>
          </section>
          <section class="modal-section">
            <div class="modal-section-heading"><span class="modal-step">02</span><div><h3>Отраслевой контекст</h3><p>Кратко и конкретно — эти правила получат агенты фабрики.</p></div></div>
            <div class="form-grid form-grid-two">
              ${fields.map(([key, title, hint]) => `
                <label class="form-field textarea-field"><span>${title}</span><textarea data-field="${key}" rows="4" placeholder="${hint}">${value(key)}</textarea></label>
              `).join('')}
            </div>
            <div class="form-grid form-grid-two svg-grid">
              <label class="form-field textarea-field"><span>SVG-макет для арт-директора и Visual-FX <i>без внешних ресурсов</i></span><textarea data-field="svgPreview" rows="5" spellcheck="false" placeholder="Вставьте локальный фрагмент &lt;svg&gt;…&lt;/svg&gt;">${value('svgPreview')}</textarea></label>
              <div class="svg-preview-panel"><span>Локальный предпросмотр</span><div class="svg-preview-host" data-svg-preview></div></div>
            </div>
          </section>
          <section class="modal-section">
            <div class="modal-section-heading"><span class="modal-step">03</span><div><h3>Каналы связи</h3><p>Выберите способы связи, которые будут показаны на сайте.</p></div></div>
            <div class="channel-options">${channelOptions.map((channel) => `<label class="channel-option"><input type="checkbox" data-channel="${escapeHtml(channel)}" ${cartridge.channels.includes(channel) ? 'checked' : ''} /><span>${escapeHtml(channel)}</span></label>`).join('')}</div>
          </section>
          <section class="modal-section brief-section">
            <div class="modal-section-heading"><span class="modal-step">04</span><div><h3>Краткое ТЗ сайта</h3><p>Эти сведения позднее войдут в START_PROMPT.txt.</p></div></div>
            <div class="form-grid form-grid-four">
              <label class="form-field"><span>Ниша</span><input data-field="projectBrief.niche" value="${escapeHtml(cartridge.projectBrief.niche)}" placeholder="Например, ремонт квартир" /></label>
              <label class="form-field"><span>Город</span><input data-field="projectBrief.city" value="${escapeHtml(cartridge.projectBrief.city)}" placeholder="Город или регион" /></label>
              <label class="form-field field-wide"><span>Главная цель</span><input data-field="projectBrief.goal" value="${escapeHtml(cartridge.projectBrief.goal)}" placeholder="Какое действие должен совершить посетитель?" /></label>
              <label class="form-field field-wide"><span>Особые пожелания</span><textarea data-field="projectBrief.wishes" rows="3" placeholder="Ограничения, требования к структуре и содержанию">${escapeHtml(cartridge.projectBrief.wishes)}</textarea></label>
            </div>
          </section>
        </div>
        <footer class="modal-footer"><span class="modal-save-note"><span class="footer-led"></span>Изменения сохраняются автоматически на этом устройстве</span><button type="button" class="modal-done-button" data-modal-close>Готово</button></footer>
      </section>
    </div>`;
}

export function mountCartridgeModal(container, store, toast) {
  let layer;
  function open() {
    layer?.remove();
    store.selectNode('node_cartridge');
    const slug = normalizeSlug(store.getState().cartridge.slug);
    if (slug !== store.getState().cartridge.slug) store.updateCartridge('slug', slug);
    container.insertAdjacentHTML('beforeend', renderForm(store.getState().cartridge));
    layer = container.querySelector('[data-modal-layer]');
    layer.hidden = false;
    renderSvgPreview(layer.querySelector('[data-svg-preview]'), store.getState().cartridge.svgPreview);
    layer.querySelector('[data-field="slug"]').focus();
  }
  function close() {
    layer?.remove();
    layer = null;
  }
  container.addEventListener('click', (event) => {
    if (event.target.closest('[data-open-cartridge]')) open();
  });
  container.addEventListener('click', (event) => {
    if (!layer) return;
    if (event.target.closest('[data-modal-close]') || event.target === layer) close();
    const mode = event.target.closest('[data-mode]');
    if (mode) {
      store.updateCartridge('mode', mode.dataset.mode);
      layer.querySelectorAll('[data-mode]').forEach((button) => button.classList.toggle('selected', button === mode));
    }
    if (event.target.closest('[data-clear-form]')) {
      store.replaceCartridge(createDefaultCartridge());
      toast.show('Форма очищена. Активирован универсальный режим.', 'success');
      open();
    }
    if (event.target.closest('[data-load-sample]')) {
      store.activateAllWorkshops();
      store.replaceCartridge(sampleCartridge);
      toast.show('Пример «Электрик РФ» загружен и сохранён локально.', 'success');
      open();
    }
  });
  container.addEventListener('input', (event) => {
    const input = event.target.closest('[data-field]');
    if (!input || !layer) return;
    if (input.dataset.field === 'slug') {
      const normalized = normalizeSlug(input.value);
      if (input.value !== normalized) {
        const cursor = input.selectionStart;
        input.value = normalized;
        input.setSelectionRange(Math.min(cursor, normalized.length), Math.min(cursor, normalized.length));
      }
    }
    store.updateCartridge(input.dataset.field, input.value);
    if (input.dataset.field === 'svgPreview') renderSvgPreview(layer.querySelector('[data-svg-preview]'), input.value);
  });
  container.addEventListener('change', (event) => {
    const checkbox = event.target.closest('[data-channel]');
    if (!checkbox) return;
    const channels = new Set(store.getState().cartridge.channels);
    if (checkbox.checked) channels.add(checkbox.dataset.channel);
    else channels.delete(checkbox.dataset.channel);
    store.updateCartridge('channels', [...channels]);
  });
  container.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && layer) close();
  });
  return { open, close };
}
