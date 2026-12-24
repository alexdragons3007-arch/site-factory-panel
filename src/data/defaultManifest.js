const defaultManifest = {
  "schemaVersion": "2.0.0",
  "factoryName": "site-factory-core",
  "engine": "github-copilot",
  "engineConfig": { "agentDirectory": ".github/agents/", "rulesDirectory": ".factory/rules/" },
  "backupEngine": "roo-code",
  "backupEngineConfig": { "modesFile": ".roomodes", "rulesDirectory": ".factory/rules/" },
  "stack": { "default": { "id": "vite-tailwind-vanilla", "label": "HTML5 + Tailwind CSS + Modular Vanilla JS (Vite)", "runtimeConfigPath": "public/config.js", "deployTarget": "github-pages" }, "optional": [] },
  "cartridgeSystem": { "directory": ".context", "schemaFile": ".context/_CARTRIDGE_SCHEMA.md", "templateFile": ".context/_TEMPLATE_CARTRIDGE.md", "activeMountFile": ".context/ACTIVE.md", "loadedCartridges": [] },
  "statusProtocol": { "markers": ["[DRAFT]", "[READY]", "[IN_PROGRESS]", "[BUGS_FOUND]", "[APPROVED]"], "handoffMechanism": "new_task" },
  "nodes": [
    { "id": "node_cartridge", "type": "context", "slug": "context-cartridge", "label": "Отраслевой картридж", "sourcePath": ".context/ACTIVE.md", "rulesPath": ".factory/rules/00-constitution.md", "io": { "reads": [".factory/rules/00-constitution.md", ".context/ACTIVE.md", ".context/_CARTRIDGE_SCHEMA.md", ".context/_TEMPLATE_CARTRIDGE.md"], "writes": [".context/ACTIVE.md"] }, "ui": { "x": 90, "y": 270, "accent": "#d97706" } },
    { "id": "node_orchestrator", "type": "agent", "slug": "orchestrator", "label": "Оркестратор (Тимлид)", "rulesPath": ".factory/rules/01-orchestrator.md", "permissions": { "tools": ["read", "edit"], "fileRegex": "^(docs/PLAN\\.md|\\.context/ACTIVE\\.md)$" }, "io": { "reads": [".factory/rules/00-constitution.md", ".factory/rules/01-orchestrator.md", ".context/ACTIVE.md", "docs/PLAN.md"], "writes": ["docs/PLAN.md", ".context/ACTIVE.md"] }, "ui": { "x": 300, "y": 110, "accent": "#4f46e5" } },
    { "id": "node_strategist", "type": "agent", "slug": "strategist", "label": "Смысловик (Прототип и тексты)", "rulesPath": ".factory/rules/02-strategist.md", "permissions": { "tools": ["read", "edit"], "fileRegex": "^docs/CONTENT_SPEC\\.md$" }, "io": { "reads": [".factory/rules/00-constitution.md", ".factory/rules/02-strategist.md", ".context/ACTIVE.md", "docs/PLAN.md"], "writes": ["docs/CONTENT_SPEC.md"] }, "ui": { "x": 510, "y": 270, "accent": "#059669" } },
    { "id": "node_art_director", "type": "agent", "slug": "art-director", "label": "Арт-директор (Дизайн и Motion)", "rulesPath": ".factory/rules/03-art-director.md", "permissions": { "tools": ["read", "edit"], "fileRegex": "^docs/DESIGN_SYSTEM\\.md$" }, "io": { "reads": [".factory/rules/00-constitution.md", ".factory/rules/03-art-director.md", ".context/ACTIVE.md", "docs/PLAN.md", "docs/CONTENT_SPEC.md", ".github/copilot-instructions.md", ".roomodes", ".github/agents/"], "writes": ["docs/DESIGN_SYSTEM.md"] }, "ui": { "x": 720, "y": 270, "accent": "#db2777" } },
    { "id": "node_frontend", "type": "agent", "slug": "frontend", "label": "Frontend-сборщик", "rulesPath": ".factory/rules/04-frontend.md", "permissions": { "tools": ["read", "edit", "command"], "fileRegex": "^(index\\.html|package(-lock)?\\.json|vite\\.config\\.(js|ts)|tailwind\\.config\\.(js|ts)|postcss\\.config\\.(js|ts)|src/.*|public/.*)$" }, "io": { "reads": [".factory/rules/00-constitution.md", ".factory/rules/04-frontend.md", ".context/ACTIVE.md", "docs/PLAN.md", "docs/CONTENT_SPEC.md", "docs/DESIGN_SYSTEM.md"], "writes": ["index.html", "package.json", "package-lock.json", "vite.config.js", "tailwind.config.js", "postcss.config.js", "public/config.js", "src/"] }, "ui": { "x": 930, "y": 270, "accent": "#2563eb" } },
    { "id": "node_visual_fx", "type": "agent", "slug": "visual-fx", "label": "Visual-FX", "rulesPath": ".factory/rules/05-visual-fx.md", "permissions": { "tools": ["read", "edit", "command"], "fileRegex": "^(src/.*|docs/PLAN\\.md)$" }, "io": { "reads": [".factory/rules/00-constitution.md", ".factory/rules/03-art-director.md", ".factory/rules/04-frontend.md", ".factory/rules/05-visual-fx.md", ".context/ACTIVE.md", "docs/PLAN.md", "docs/CONTENT_SPEC.md", "docs/DESIGN_SYSTEM.md", "public/config.js", "src/"], "writes": ["src/", "docs/PLAN.md"] }, "ui": { "x": 1140, "y": 270, "accent": "#7c3aed" } },
    { "id": "node_qa_devops", "type": "agent", "slug": "qa-devops", "label": "QA & DevOps", "rulesPath": ".factory/rules/06-qa-devops.md", "permissions": { "tools": ["read", "edit", "browser", "command"], "fileRegex": "^(docs/QA_REPORT\\.md|docs/PLAN\\.md)$" }, "io": { "reads": [".factory/rules/00-constitution.md", ".factory/rules/04-frontend.md", ".factory/rules/05-visual-fx.md", ".factory/rules/06-qa-devops.md", ".context/ACTIVE.md", "docs/PLAN.md", "docs/CONTENT_SPEC.md", "docs/DESIGN_SYSTEM.md", "index.html", "src/", "public/config.js"], "writes": ["docs/QA_REPORT.md", "docs/PLAN.md"] }, "ui": { "x": 1350, "y": 110, "accent": "#dc2626" } }
  ],
  "edges": [
    { "id": "e_cartridge_orchestrator", "source": "node_cartridge", "target": "node_orchestrator", "type": "context-inject", "artifact": ".context/ACTIVE.md" },
    { "id": "e_cartridge_strategist", "source": "node_cartridge", "target": "node_strategist", "type": "context-inject", "artifact": ".context/ACTIVE.md" },
    { "id": "e_cartridge_art", "source": "node_cartridge", "target": "node_art_director", "type": "context-inject", "artifact": ".context/ACTIVE.md" },
    { "id": "e_cartridge_frontend", "source": "node_cartridge", "target": "node_frontend", "type": "context-inject", "artifact": ".context/ACTIVE.md" },
    { "id": "e_cartridge_visual_fx", "source": "node_cartridge", "target": "node_visual_fx", "type": "context-inject", "artifact": ".context/ACTIVE.md" },
    { "id": "e_cartridge_qa", "source": "node_cartridge", "target": "node_qa_devops", "type": "context-inject", "artifact": ".context/ACTIVE.md" },
    { "id": "e_orch_strat", "source": "node_orchestrator", "target": "node_strategist", "type": "handoff", "artifact": "docs/PLAN.md", "condition": "Stage 1: Content" },
    { "id": "e_strat_art", "source": "node_strategist", "target": "node_art_director", "type": "handoff", "artifact": "docs/CONTENT_SPEC.md", "condition": "status == [READY]" },
    { "id": "e_art_front", "source": "node_art_director", "target": "node_frontend", "type": "handoff", "artifact": "docs/DESIGN_SYSTEM.md", "condition": "status == [READY]" },
    { "id": "e_front_visual", "source": "node_frontend", "target": "node_visual_fx", "type": "handoff", "artifact": "src/", "condition": "build == PASS" },
    { "id": "e_visual_qa", "source": "node_visual_fx", "target": "node_qa_devops", "type": "handoff", "artifact": "src/", "condition": "Visual-FX stage complete" },
    { "id": "e_qa_front_bugloop", "source": "node_qa_devops", "target": "node_frontend", "type": "loop-back", "artifact": "docs/QA_REPORT.md", "condition": "status == [BUGS_FOUND]" },
    { "id": "e_qa_visual_bugloop", "source": "node_qa_devops", "target": "node_visual_fx", "type": "loop-back", "artifact": "docs/QA_REPORT.md", "condition": "status == [BUGS_FOUND]" },
    { "id": "e_qa_orch_done", "source": "node_qa_devops", "target": "node_orchestrator", "type": "complete", "artifact": "docs/QA_REPORT.md", "condition": "status == [APPROVED]" }
  ],
  "presets": [
    { "id": "rf-autonomous", "label": "Автономная сборка для РФ", "description": "Сайт работает без внешних runtime-ресурсов.", "enabled": true, "default": true, "settings": { "localAssets": true, "systemFonts": true, "googleFonts": false, "externalCdn": false, "analytics": false, "threeJs": false } },
    { "id": "no-forms-152fz", "label": "Формы без сбора персональных данных", "description": "Технический preset: не собирать персональные данные через формы; не является юридической гарантией.", "enabled": true, "default": false, "settings": { "personalDataCollectionViaForms": false } },
    { "id": "industrial-dark", "label": "Индустриальная тёмная тема", "description": "Визуальная тема без изменения ограничений автономности РФ.", "enabled": true, "default": false, "settings": { "theme": "industrial-dark" } },
    { "id": "fast-redesign", "label": "Быстрый редизайн готового шаблона", "description": "Только тиражирование готового шаблона: запускаются Visual-FX и QA-DevOps. Контент, public/config.js и логика неизменны.", "enabled": true, "default": false, "settings": { "stages": ["visual-fx", "qa-devops"], "requiresApprovedTemplate": true, "templateMode": "replicate-only", "allowContentChanges": false, "allowConfigChanges": false, "allowLogicChanges": false, "localAssets": true, "systemFonts": true, "googleFonts": false, "externalCdn": false, "analytics": false, "threeJs": false, "preservePreviewImage": true, "respectReducedMotion": true } }
  ]
};

export default defaultManifest;
