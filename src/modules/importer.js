import { createDefaultCartridge } from '../state/store.js';
import { normalizeSlug } from '../utils/slug.js';

const sectionFields = {
  1: 'audience',
  2: 'terminology',
  3: 'pricing',
  4: 'trust',
  5: 'visualCodes',
  6: 'stopList',
};

function scalar(value) {
  const clean = value.trim();
  if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
    return clean.slice(1, -1).replaceAll('\\"', '"').replaceAll("\\'", "'");
  }
  if (clean.startsWith('[') && clean.endsWith(']')) {
    return clean.slice(1, -1).split(',').map((item) => scalar(item)).filter(Boolean).join(', ');
  }
  return clean;
}

export function parseCartridgeMarkdown(source) {
  const frontmatter = source.match(/^\s*---\s*\r?\n([\s\S]*?)\r?\n---(?:\s*\r?\n|$)/);
  if (!frontmatter) throw new Error('В Markdown не найдена YAML-шапка между строками --- .');
  const metadata = {};
  const metadataLines = frontmatter[1].split(/\r?\n/);
  for (let index = 0; index < metadataLines.length; index += 1) {
    const line = metadataLines[index];
    const match = line.match(/^\s*(id|title|region|version|tags)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    if (match[1] === 'tags' && !match[2]) {
      const tags = [];
      while (index + 1 < metadataLines.length && /^\s*-\s+/.test(metadataLines[index + 1])) {
        tags.push(scalar(metadataLines[index + 1].replace(/^\s*-\s+/, '')));
        index += 1;
      }
      metadata.tags = tags.join(', ');
    } else {
      metadata[match[1]] = scalar(match[2]);
    }
  }
  const sections = new Map();
  let currentSection = null;
  for (const line of source.slice(frontmatter[0].length).split(/\r?\n/)) {
    const heading = line.match(/^##\s*([1-6])(?:[.)\s:-]+)?(.*)$/);
    if (heading) {
      currentSection = Number(heading[1]);
      sections.set(currentSection, []);
      continue;
    }
    if (/^##\s/.test(line)) {
      currentSection = null;
      continue;
    }
    if (currentSection) sections.get(currentSection).push(line);
  }
  if (sections.size === 0) throw new Error('Не найдены разделы картриджа ## 1 … ## 6.');
  const cartridge = { ...createDefaultCartridge(), mode: 'custom' };
  cartridge.slug = normalizeSlug(metadata.id || '');
  cartridge.title = metadata.title || '';
  cartridge.region = metadata.region || 'RU';
  cartridge.version = metadata.version || '2.0.0';
  cartridge.tags = metadata.tags || '';
  for (const [number, field] of Object.entries(sectionFields)) {
    const text = (sections.get(Number(number)) || []).join('\n').trim();
    if (field === 'visualCodes') {
      const svg = text.match(/```(?:svg|xml)?\s*\r?\n([\s\S]*?)```/i);
      if (svg) cartridge.svgPreview = svg[1].trim();
      cartridge.visualCodes = text;
    } else {
      cartridge[field] = text;
    }
  }
  return cartridge;
}

export function mountImporter({ button, container, store, toast }) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,.md,application/json,text/markdown,text/plain';
  input.hidden = true;
  input.setAttribute('aria-label', 'Выберите файл конфигурации');
  container.append(input);

  button.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        let manifest;
        try {
          manifest = JSON.parse(content);
        } catch {
          throw new Error('Файл не является корректным JSON.');
        }
        store.importManifest(manifest);
        toast.show(`Манифест «${file.name}» загружен.`, 'success');
      } else if (file.name.toLowerCase().endsWith('.md')) {
        store.replaceCartridge(parseCartridgeMarkdown(content));
        toast.show(`Картридж «${file.name}» загружен в редактор.`, 'success');
        container.dispatchEvent(new CustomEvent('open-cartridge-editor', { bubbles: true }));
      } else {
        throw new Error('Поддерживаются только файлы .json и .md.');
      }
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Не удалось импортировать файл.', 'error');
    } finally {
      input.value = '';
    }
  });
}
