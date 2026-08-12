#!/usr/bin/env node
/**
 * Tools de codegen para o MCP server.
 * Focadas em gerar/consumir código, não apenas consultar metadados.
 *
 * Tools:
 *  - get_component_props(name)  → assinatura TS de props extraída da interface
 *  - get_usage_example(name)    → primeiro <Story> de uma .stories.tsx
 *  - compose_screen(template)   → template JSX de tela (login, dashboard, listing, detail, wizard)
 */

import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, "..");
const REPO_ROOT = resolve(__dirname, "..", "..");
const SHADCN_DIR = join(REPO_ROOT, "src", "components", "shadcn");
const BLOCKS_DIR = join(REPO_ROOT, "src", "components", "blocks");

// ------------------------------------------------------------------
// Localização de arquivos
// ------------------------------------------------------------------

async function findComponentFile(name) {
  for (const dir of [SHADCN_DIR, BLOCKS_DIR]) {
    const p = join(dir, `${name}.tsx`);
    try { await readFile(p); return p; } catch { /* try next */ }
  }
  return null;
}

async function findStoryFile(name) {
  for (const dir of [SHADCN_DIR, BLOCKS_DIR]) {
    const p = join(dir, `${name}.stories.tsx`);
    try { await readFile(p); return p; } catch { /* try next */ }
  }
  return null;
}

// ------------------------------------------------------------------
// Parsing de interface TS (regex simplificado, suficiente para DS)
// ------------------------------------------------------------------

/**
 * Extrai campos de uma `interface XxxProps { ... }` ou `type XxxProps = { ... }`.
 * Retorna: { name, type, optional, default, jsdoc }
 */
function extractPropsInterface(source) {
  // Tenta achar a primeira Props interface/type declaration
  const propsRe = /(?:interface|type)\s+(\w+Props)\s*(?:extends[^{]+)?[={]\s*\{([\s\S]*?)\n\}/;
  const m = source.match(propsRe);
  if (!m) return null;

  const interfaceName = m[1];
  const body = m[2];
  const fields = [];

  // Cada campo: name?: type  ou  name: type
  // Suporta tipo básico, union, intersection e JSDoc acima
  const fieldRe = /(?:^|\n)\s*(?:\/\*\*\s*([\s\S]*?)\s*\*\/\s*)?(\w+)(\?)?:\s*([^;\n]+?)(?:\s*=\s*([^;\n]+))?\s*;?\s*(?=\n|$)/g;
  let f;
  while ((f = fieldRe.exec(body)) !== null) {
    const [, jsdoc, name, optional, type, defaultValue] = f;
    fields.push({
      name,
      type: type.trim(),
      optional: !!optional,
      default: defaultValue ? defaultValue.trim() : null,
      jsdoc: jsdoc ? jsdoc.replace(/^\s*\*\s?/gm, "").trim() : null,
    });
  }

  return { interfaceName, fields };
}

// ------------------------------------------------------------------
// Tool 1: get_component_props
// ------------------------------------------------------------------

export async function getComponentProps({ name }) {
  const file = await findComponentFile(name);
  if (!file) {
    return { error: `Component '${name}' not found in shadcn/ or blocks/` };
  }
  const source = await readFile(file, "utf8");
  const props = extractPropsInterface(source);

  if (!props) {
    return {
      name,
      path: file.replace(REPO_ROOT + "/", ""),
      error: "Could not find Props interface in source. Component may use inferred types.",
    };
  }

  return {
    name,
    path: file.replace(REPO_ROOT + "/", ""),
    interfaceName: props.interfaceName,
    props: props.fields,
    note: "Types are simplified regex parses; for canonical types consult the generated .d.ts in dist/",
  };
}

// ------------------------------------------------------------------
// Tool 2: get_usage_example
// ------------------------------------------------------------------

export async function getUsageExample({ name }) {
  const storyFile = await findStoryFile(name);
  if (!storyFile) {
    return { error: `No .stories.tsx found for '${name}'` };
  }
  const source = await readFile(storyFile, "utf8");

  // Extrai o primeiro export const Xxx = (...) => (...)
  // Heurística: pega o body entre `{` (após `=>`) e o `args:` ou último `}` antes de `} satisfies StoryObj`
  const storyRe = /export\s+const\s+\w+\s*[:=][^{]*\{([\s\S]*?)\}\s*(?:satisfies|as)\s+StoryObj/m;
  const m = source.match(storyRe);
  if (!m) {
    // fallback: devolve o source inteiro da story
    return {
      name,
      path: storyFile.replace(REPO_ROOT + "/", ""),
      raw: source.slice(0, 2000),
      note: "Could not extract first story cleanly; returning raw source.",
    };
  }

  // Procura o JSX dentro do render: () => (...)
  const renderRe = /render:\s*\(\)\s*=>\s*\(([\s\S]*?)\)\s*[,}]/;
  const r = m[1].match(renderRe);

  let jsx = null;
  if (r) {
    jsx = r[1].trim();
  }

  // Extrai args se houver
  const argsRe = /args:\s*\{([\s\S]*?)\n\s{2}\}/;
  const a = m[1].match(argsRe);

  return {
    name,
    path: storyFile.replace(REPO_ROOT + "/", ""),
    jsx,
    args: a ? a[1].trim() : null,
    note: "JSX extracted from first Story's render(). Use as a starting reference; adapt props to your context.",
  };
}

// ------------------------------------------------------------------
// Tool 3: compose_screen
// ------------------------------------------------------------------

/**
 * Templates de composição. Não são código completo — são esqueletos que
 * mostram quais blocos/composições usar, na ordem correta, com props
 * obrigatórias e notas de uso.
 */
const SCREEN_TEMPLATES = {
  login: {
    name: "Login",
    description: "Tela de autenticação com logo, formulário e footer.",
    imports: ['Logo', 'LoginForm', 'MarketingBanner'],
    composition: [
      { component: 'MarketingBanner', props: { variant: 'split' }, wrap: 'page' },
      { component: 'Logo', props: { variant: 'full' }, position: 'top-center' },
      { component: 'LoginForm', props: { onSubmit: 'handleAuth' }, position: 'center' },
    ],
    example: `<MarketingBanner variant="split" className="min-h-screen">
  <div className="flex flex-col items-center gap-8 max-w-md w-full">
    <Logo variant="full" className="h-8" />
    <LoginForm onSubmit={handleAuth} />
  </div>
</MarketingBanner>`,
    notes: [
      "Use MarketingBanner variant='split' para ter o lado visual + formulário.",
      "LoginForm já tem validação Zod integrada — não duplicar.",
      "Em mobile, split vira stacked automaticamente.",
    ],
  },

  dashboard: {
    name: "Dashboard",
    description: "Tela inicial com métricas e gráficos.",
    imports: ['PageLayout', 'Topbar', 'Sidebar', 'DashboardMetrics', 'DashboardCharts', 'ActivityTimeline'],
    composition: [
      { component: 'PageLayout' },
      { component: 'Topbar', slot: 'topbar' },
      { component: 'Sidebar', slot: 'sidebar' },
      { component: 'main' },
      { component: 'DashboardMetrics', slot: 'main-top' },
      { component: 'DashboardCharts', slot: 'main' },
      { component: 'ActivityTimeline', slot: 'main-bottom' },
    ],
    example: `<PageLayout>
  <Topbar user={user} onSearch={...} />
  <Sidebar items={navItems} />
  <main className="flex-1 p-6 space-y-6">
    <PageHeader title="Dashboard" />
    <DashboardMetrics metrics={metrics} />
    <DashboardCharts data={chartData} />
    <ActivityTimeline events={events} />
  </main>
</PageLayout>`,
    notes: [
      "Use PageHeader antes de qualquer conteúdo de página.",
      "Metrics em grid de 4 colunas em desktop, 2 em tablet, 1 em mobile.",
      "Charts com altura fixa (h-64 ou h-80) para evitar layout shift.",
    ],
  },

  listing: {
    name: "Listing (Listagem com filtros)",
    description: "Tela de listagem com filtros, tabela e estados.",
    imports: ['PageLayout', 'Topbar', 'Sidebar', 'AdvancedFilter', 'DataTable', 'EmptyState'],
    composition: [
      { component: 'PageLayout' },
      { component: 'Topbar' },
      { component: 'Sidebar' },
      { component: 'AdvancedFilter', slot: 'main-top', props: { onApply: 'handleFilter' } },
      { component: 'DataTable', slot: 'main', props: { columns, data } },
      { component: 'EmptyState', slot: 'main', when: 'data.length === 0' },
    ],
    example: `<PageLayout>
  <Topbar />
  <Sidebar />
  <main className="flex-1 p-6 space-y-4">
    <PageHeader title="Usuários" actions={<Button>Novo usuário</Button>} />
    <AdvancedFilter fields={fields} onApply={setFilters} />
    {data.length === 0
      ? <EmptyState title="Nenhum usuário" />
      : <DataTable columns={columns} data={data} />
    }
  </main>
</PageLayout>`,
    notes: [
      "Sempre combine AdvancedFilter + DataTable — não invente layout custom.",
      "EmptyState é obrigatório quando data está vazio (princípio do design).",
      "Use PageHeader actions slot para CTAs primárias.",
    ],
  },

  detail: {
    name: "Detail (Detalhe com drawer)",
    description: "Tela de detalhe com tabela + drawer lateral.",
    imports: ['PageLayout', 'DataTable', 'DetailDrawer', 'ActivityTimeline'],
    composition: [
      { component: 'PageLayout' },
      { component: 'DataTable', slot: 'main' },
      { component: 'DetailDrawer', slot: 'overlay', when: 'selectedRow !== null' },
    ],
    example: `<PageLayout>
  <DataTable
    columns={columns}
    data={data}
    onRowClick={setSelectedRow}
  />
  <DetailDrawer open={!!selected} onOpenChange={() => setSelected(null)}>
    <ActivityTimeline events={selected?.events || []} />
  </DetailDrawer>
</PageLayout>`,
    notes: [
      "DetailDrawer SEMPRE controlado (open + onOpenChange).",
      "Não usar Modal/Dialog para detalhes de linha — use DetailDrawer.",
      "ActivityTimeline dentro do drawer é o padrão canônico.",
    ],
  },

  wizard: {
    name: "Wizard (Criação multi-step)",
    description: "Fluxo de criação com steps, validação e progresso.",
    imports: ['CreationWizard', 'Stepper'],
    composition: [
      { component: 'CreationWizard', props: { steps, onComplete: 'handleCreate' } },
    ],
    example: `<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <CreationWizard
      steps={[
        { title: 'Dados básicos', fields: <BasicFields /> },
        { title: 'Permissões', fields: <PermissionsFields /> },
        { title: 'Revisão', fields: <Review /> },
      ]}
      onComplete={handleCreate}
    />
  </DialogContent>
</Dialog>`,
    notes: [
      "Use CreationWizard para fluxos de 3+ steps. Para 1-2 steps, use Form direto.",
      "Cada step recebe fields como JSX — não passe schemas aqui.",
      "Validação fica em cada step, não no wizard.",
    ],
  },
};

export async function composeScreen({ template }) {
  const tpl = SCREEN_TEMPLATES[template];
  if (!tpl) {
    return {
      error: `Template '${template}' not found. Available: ${Object.keys(SCREEN_TEMPLATES).join(", ")}`,
    };
  }
  return tpl;
}

export function listScreenTemplates() {
  return Object.entries(SCREEN_TEMPLATES).map(([key, tpl]) => ({
    key,
    name: tpl.name,
    description: tpl.description,
    imports: tpl.imports,
  }));
}
