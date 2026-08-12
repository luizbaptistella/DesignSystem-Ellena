// ============================================================
// SYNC — orquestrador: MCP → Figma
// ============================================================
// 1. Conecta no MCP server (localhost:8765)
// 2. Lista componentes via MCP
// 3. Para cada um, busca definição + tokens
// 4. Cria nodes no Figma via REST API
//
// Uso:
//   FIGMA_TOKEN=figd_xxx FIGMA_FILE_KEY=MvNaoT3lUfXzRB8rOH5srI \
//     node sync.js [component1 component2 ...]
//
// Se nenhum componente for passado, sincroniza TODOS.
// ============================================================

const { MCPClient } = require('./mcp-client');
const { FigmaClient } = require('./figma-client');
const { TokenResolver } = require('./token-resolver');
const { buildButton } = require('./component-builders/button');
const { buildAlert } = require('./component-builders/alert');
const { buildCard } = require('./component-builders/card');
const { buildBadge } = require('./component-builders/badge');

const BUILDERS = {
  Button: buildButton,
  Alert: buildAlert,
  Card: buildCard,
  Badge: buildBadge,
};

async function main() {
  const figmaToken = process.env.FIGMA_TOKEN;
  const figmaFileKey = process.env.FIGMA_FILE_KEY;
  const args = process.argv.slice(2);

  if (!figmaToken) {
    console.error('❌ FIGMA_TOKEN não definido');
    console.error('   export FIGMA_TOKEN=figd_...');
    process.exit(1);
  }
  if (!figmaFileKey) {
    console.error('❌ FIGMA_FILE_KEY não definido');
    console.error('   export FIGMA_FILE_KEY=MvNaoT3lUfXzRB8rOH5srI');
    process.exit(1);
  }

  console.log('🔌 Conectando no MCP server...');
  const mcp = new MCPClient();
  // Smoke test
  try {
    const tools = await mcp.listTools();
    console.log(`   ✅ ${tools.tools.length} tools disponíveis`);
  } catch (e) {
    console.error(`   ❌ MCP não acessível: ${e.message}`);
    console.error('   Verifique se supergateway está rodando em :8765');
    process.exit(1);
  }

  const tokens = new TokenResolver(mcp);
  const figma = new FigmaClient(figmaToken, figmaFileKey);

  // 1. Lista componentes (do MCP ou do argumento)
  let toBuild = args.length ? args : Object.keys(BUILDERS);
  console.log(`\n📦 Componentes a sincronizar: ${toBuild.join(', ')}`);

  // 2. Para cada componente: busca definição + gera nodes
  const allNodes = [];
  for (const name of toBuild) {
    const builder = BUILDERS[name];
    if (!builder) {
      console.warn(`   ⚠️  Sem builder para "${name}", pulando`);
      continue;
    }

    console.log(`\n🔨 ${name}:`);
    try {
      const def = await mcp.getComponent(name);
      console.log(`   📋 ${def.variants?.length || 0} variants`);

      const nodes = await builder({ tokens });
      // Posiciona em grid: 4 colunas
      const COLS = 4;
      const SPACING = 24;
      nodes.forEach((n, i) => {
        n.x = (i % COLS) * 200 + SPACING;
        n.y = Math.floor(i / COLS) * 80 + SPACING;
        // Anexa como child da página raiz (Figma REST: omitir parent = cria no root)
      });

      allNodes.push(...nodes);
      console.log(`   ✅ ${nodes.length} nodes gerados`);
    } catch (e) {
      console.error(`   ❌ Erro: ${e.message}`);
    }
  }

  if (allNodes.length === 0) {
    console.log('\n⚠️  Nenhum node para criar. Saindo.');
    process.exit(0);
  }

  // 3. Cria no Figma
  console.log(`\n🚀 Criando ${allNodes.length} nodes no Figma...`);
  try {
    const result = await figma.createNodes(allNodes);
    console.log('   ✅ SUCESSO!');
    console.log('   IDs criados:', JSON.stringify(result.nodes?.created || {}, null, 2));
  } catch (e) {
    console.error(`   ❌ Figma API error: ${e.message}`);
    console.error('\n   Dica: verifique se FIGMA_TOKEN tem scope file:write');
    process.exit(1);
  }

  console.log('\n🎉 Sync completo!');
}

main().catch((e) => {
  console.error('💥 Erro fatal:', e);
  process.exit(1);
});
