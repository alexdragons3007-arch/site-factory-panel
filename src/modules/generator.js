import defaultManifest from '../data/defaultManifest.js';
import { normalizeSlug } from '../utils/slug.js';

const presetInstructions = {
  'rf-autonomous': 'Полная автономность для РФ: только локальные ресурсы, системные шрифты; не подключать внешние CDN, Google Fonts и аналитику.',
  'no-forms-152fz': 'Не создавать формы сбора персональных данных и не запрашивать такие данные.',
  'industrial-dark': 'Использовать индустриальную тёмную визуальную тему.',
  'fast-redesign': 'Только редизайн и тиражирование утверждённого шаблона; не менять контент, public/config.js и бизнес-логику.',
};

const cartridgeSections = [
  ['1. Аудитория и боли', 'audience'],
  ['2. Терминология и нормативы', 'terminology'],
  ['3. Прайс-логика и интерактив', 'pricing'],
  ['4. Факторы доверия', 'trust'],
  ['5. Визуальные коды', 'visualCodes'],
  ['6. Нишевый стоп-лист', 'stopList'],
];

function yamlString(value) {
  return JSON.stringify(String(value ?? ''));
}

function toSlug(value, fallback = 'custom-cartridge') {
  return normalizeSlug(value) || fallback;
}

function activeAgentNodes(state) {
  return state.nodes.filter((node) => node.type === 'agent' && node.active);
}

function activePresetIds(state) {
  return Object.entries(state.presets)
    .filter(([, enabled]) => enabled)
    .map(([id]) => id);
}

function channelsList(channels) {
  return channels.length ? channels.map((channel) => `- ${channel}`).join('\n') : '- Не выбраны';
}

function autonomyRules() {
  return [
    '- Не подключать Google Fonts, внешние CDN или удалённые runtime-ресурсы.',
    '- Не добавлять аналитику и сторонние трекеры.',
    '- Использовать системные шрифты и локальные ресурсы.',
  ].join('\n');
}

function renderCartridge(cartridge, slug) {
  const tags = cartridge.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  const sections = cartridgeSections
    .map(([title, field]) => `## ${title}\n\n${cartridge[field]?.trim() || 'Не указано.'}`)
    .join('\n\n');

  return [
    '---',
    `id: ${yamlString(slug)}`,
    'type: cartridge',
    `title: ${yamlString(cartridge.title || slug)}`,
    `region: ${yamlString(cartridge.region || 'RU')}`,
    `version: ${yamlString(cartridge.version || '2.0.0')}`,
    `tags: ${JSON.stringify(tags)}`,
    '---',
    '',
    '# Отраслевой картридж',
    '',
    sections,
    '',
    '## Каналы связи',
    '',
    channelsList(cartridge.channels),
    '',
    '## Ограничения РФ-автономности',
    '',
    autonomyRules(),
    ...(cartridge.svgPreview?.trim()
      ? ['', '## SVG-превью', '', '```svg', cartridge.svgPreview.trim(), '```']
      : []),
    '',
  ].join('\n');
}

function renderActiveContext(state, cartridgePath, slug) {
  const cartridge = state.cartridge;
  const agents = activeAgentNodes(state);
  const channels = channelsList(cartridge.channels);

  if (cartridge.mode === 'universal') {
    return [
      '# Активный контекст Site Factory',
      '',
      'activeCartridge: "NONE" (UNIVERSAL_MODE)',
      '',
      'Картридж не подключён. Следуйте общему регламенту `.factory/rules/00-constitution.md`.',
      'Применяйте эти инструкции ко всем активным цехам:',
      ...agents.map((node) => `- ${node.label}: ${node.rulesPath}`),
      ...(agents.length ? [] : ['- Активные агентные цеха не выбраны.']),
      '',
      'Каналы связи:',
      channels,
      '',
      'Соблюдайте ограничения РФ-автономности: локальные ресурсы, системные шрифты, без Google Fonts, внешних CDN и аналитики.',
      '',
    ].join('\n');
  }

  const tags = cartridge.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  return [
    '# Активный контекст Site Factory',
    '',
    `activeCartridge: "${cartridgePath}"`,
    `Название: ${cartridge.title || slug}`,
    `Теги: ${tags.length ? tags.join(', ') : 'не указаны'}`,
    '',
    'Каналы связи:',
    channels,
    '',
    'Все активные цеха обязаны прочитать картридж перед работой.',
    'Соблюдайте ограничения РФ-автономности из картриджа и общего регламента.',
    '',
  ].join('\n');
}

function presetSummary(state) {
  const active = activePresetIds(state);
  return active.length
    ? active.map((id) => `- ${id}: ${presetInstructions[id] || 'Соблюдать настройки пресета.'}`).join('\n')
    : '- Активных пресетов нет.';
}

function renderCopilotInstructions(state, cartridgePath) {
  const agents = activeAgentNodes(state);
  const channels = channelsList(state.cartridge.channels);
  return [
    '# Инструкции Site Factory',
    '',
    'Перед началом работы прочитайте `.context/ACTIVE.md` и применимые регламенты в `.factory/rules/`.',
    `Активный контекст: \`.context/ACTIVE.md\`; картридж: \`${cartridgePath}\`.`,
    '',
    '## Активные цеха',
    '',
    ...(agents.length ? agents.map((node) => `- ${node.label} — \`${node.rulesPath}\``) : ['- Нет активных агентных цехов.']),
    '',
    '## Активные пресеты',
    '',
    presetSummary(state),
    '',
    '## Каналы связи проекта',
    '',
    channels,
    '',
    'Соблюдайте регламент соответствующего цеха и не добавляйте внешние ресурсы, если этого не разрешает активная конфигурация.',
    '',
  ].join('\n');
}

function renderAgentFile(node, state) {
  const tools = node.permissions?.tools || [];
  const instructions = activePresetIds(state).map((id) => `- ${presetInstructions[id] || id}`).join('\n');
  return [
    '---',
    `name: ${yamlString(node.label)}`,
    `description: ${yamlString(`Цех «${node.label}» Site Factory. Следуйте регламенту ${node.rulesPath}.`)}`,
    `tools: ${JSON.stringify(tools)}`,
    '---',
    '',
    `# Цех: ${node.label}`,
    '',
    `Перед работой прочитайте \`${node.rulesPath}\`, \`.context/ACTIVE.md\` и применимые регламенты в \`.factory/rules/\`.`,
    '',
    '## Активные пресеты',
    '',
    instructions || '- Активных пресетов нет.',
    '',
  ].join('\n');
}

function renderRooModes(state) {
  const modes = activeAgentNodes(state).map((node) => {
    const instructions = [
      `Прочитайте ${node.rulesPath}, .context/ACTIVE.md и применимые файлы из .factory/rules/.`,
      ...activePresetIds(state).map((id) => presetInstructions[id] || id),
    ].join('\n');
    const groups = node.permissions?.tools || ['read'];
    return [
      `  - slug: ${yamlString(toSlug(node.slug, node.id))}`,
      `    name: ${yamlString(node.label)}`,
      `    roleDefinition: ${yamlString(`Цех «${node.label}» системы Site Factory.`)}`,
      `    whenToUse: ${yamlString(`Передача задачи цеху «${node.label}».`)}`,
      `    description: ${yamlString(`Следуйте регламенту ${node.rulesPath}.`)}`,
      `    groups: ${JSON.stringify(groups)}`,
      `    fileRegex: ${yamlString(node.permissions?.fileRegex || '.*')}`,
      `    customInstructions: ${yamlString(instructions)}`,
    ].join('\n');
  });
  return modes.length ? `customModes:\n${modes.join('\n')}\n` : 'customModes: []\n';
}

function renderStartPrompt(state, cartridgePath) {
  const presets = activePresetIds(state);
  if (state.presets['fast-redesign']) {
    return [
      'Работай в цехе Visual-FX согласно `.factory/rules/05-visual-fx.md` и `.context/ACTIVE.md`.',
      'Выполни только визуальный редизайн и тиражирование утверждённого шаблона.',
      'Строго запрещено изменять `public/config.js`, тексты сайта и бизнес-логику.',
      'Не добавляй Google Fonts, внешние CDN, аналитику или удалённые ресурсы; используй локальные файлы и системные шрифты.',
      'После завершения передай результат цеху QA-DevOps для проверки по `.factory/rules/06-qa-devops.md`.',
      '',
    ].join('\n');
  }

  const brief = state.cartridge.projectBrief;
  const briefLines = [
    ['Ниша', brief.niche],
    ['Город', brief.city],
    ['Цель', brief.goal],
    ['Особые пожелания', brief.wishes],
  ].filter(([, value]) => value?.trim()).map(([label, value]) => `- ${label}: ${value.trim()}`);
  const agents = activeAgentNodes(state);
  return [
    'Работай в цехе Orchestrator согласно `.factory/rules/01-orchestrator.md` и `.context/ACTIVE.md`.',
    '',
    'Активные цеха:',
    ...(agents.length ? agents.map((node) => `- ${node.label} (\`${node.rulesPath}\`)`) : ['- Активных агентных цехов нет.']),
    '',
    `Путь к картриджу: \`${cartridgePath}\`.`,
    `Активные пресеты: ${presets.length ? presets.join(', ') : 'нет'}.`,
    `Каналы связи: ${state.cartridge.channels.length ? state.cartridge.channels.join(', ') : 'не выбраны'}.`,
    '',
    'Краткое ТЗ сайта:',
    ...(briefLines.length ? briefLines : ['- Не заполнено.']),
    '',
    'Соблюдай регламенты цехов, сохраняй автономность для РФ и не подключай внешние шрифты, CDN или аналитику.',
    '',
  ].join('\n');
}

export function generateFactoryFiles(state) {
  const cartridgeSlug = toSlug(state.cartridge.slug);
  const cartridgePath = state.cartridge.mode === 'custom' ? `.context/${cartridgeSlug}.md` : '.context/ACTIVE.md';
  const customCartridgeEnabled = state.cartridge.mode === 'custom'
    && state.nodes.some((node) => node.id === 'node_cartridge' && node.active);
  const files = {
    '.context/ACTIVE.md': renderActiveContext(state, cartridgePath, cartridgeSlug),
  };
  if (state.cartridge.mode === 'custom') files[cartridgePath] = renderCartridge(state.cartridge, cartridgeSlug);

  const manifest = structuredClone(defaultManifest);
  manifest.engine = state.engineTarget === 'roo' ? 'roo-code' : 'github-copilot';
  manifest.backupEngine = state.engineTarget === 'copilot' ? 'roo-code' : 'github-copilot';
  manifest.engineConfig = structuredClone(state.engineTarget === 'roo'
    ? defaultManifest.backupEngineConfig
    : defaultManifest.engineConfig);
  manifest.backupEngineConfig = structuredClone(state.engineTarget === 'copilot'
    ? defaultManifest.backupEngineConfig
    : defaultManifest.engineConfig);
  manifest.nodes = state.nodes.map((node) => ({
    ...node,
    active: Boolean(node.active),
    enabled: Boolean(node.active),
    ui: { ...node.ui, x: node.x, y: node.y },
  }));
  manifest.edges = state.edges.map((edge) => ({ ...edge }));
  manifest.presets = manifest.presets.map((preset) => ({
    ...preset,
    default: Boolean(state.presets[preset.id]),
    enabled: Boolean(state.presets[preset.id]),
  }));
  manifest.cartridgeSystem.loadedCartridges = customCartridgeEnabled ? [cartridgePath] : [];
  files['factory.manifest.json'] = `${JSON.stringify(manifest, null, 2)}\n`;

  if (state.engineTarget === 'copilot' || state.engineTarget === 'both') {
    files['.github/copilot-instructions.md'] = renderCopilotInstructions(state, cartridgePath);
    for (const node of activeAgentNodes(state)) {
      files[`.github/agents/${toSlug(node.slug, node.id)}.agent.md`] = renderAgentFile(node, state);
    }
  }
  if (state.engineTarget === 'roo' || state.engineTarget === 'both') {
    files['.roomodes'] = renderRooModes(state);
  }
  files['START_PROMPT.txt'] = renderStartPrompt(state, cartridgePath);
  return files;
}
