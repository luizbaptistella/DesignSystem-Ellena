// Dry-run dos builders — só pra validar que MCP → tokens → nodes funciona
const { MCPClient } = require('./mcp-client');
const { TokenResolver } = require('./token-resolver');
const { buildButton } = require('./component-builders/button');
const { buildAlert } = require('./component-builders/alert');
const { buildCard } = require('./component-builders/card');
const { buildBadge } = require('./component-builders/badge');

(async () => {
  const mcp = new MCPClient();
  console.log('Connecting to MCP...');
  const tools = await mcp.listTools();
  console.log('Tools available:', tools.tools.length);

  const tokens = new TokenResolver(mcp);

  console.log('\n=== Button ===');
  const btns = await buildButton({ tokens });
  console.log('Generated', btns.length, 'button variants');
  console.log('Sample:', JSON.stringify({
    name: btns[0].name,
    fills: btns[0].fills,
    cornerRadius: btns[0].cornerRadius,
    height: btns[0].height,
    description: btns[0].description,
  }, null, 2));

  console.log('\n=== Alert ===');
  const alerts = await buildAlert({ tokens });
  console.log('Generated', alerts.length, 'alert variants');
  console.log('Sample:', JSON.stringify({
    name: alerts[0].name,
    fills: alerts[0].fills,
    strokes: alerts[0].strokes,
  }, null, 2));

  console.log('\n=== Card ===');
  const cards = await buildCard({ tokens });
  console.log('Generated', cards.length, 'card variants');
  console.log('Sample:', JSON.stringify({
    name: cards[0].name,
    fills: cards[0].fills,
    strokes: cards[0].strokes,
    description: cards[0].description,
  }, null, 2));

  console.log('\n=== Badge ===');
  const badges = await buildBadge({ tokens });
  console.log('Generated', badges.length, 'badge variants');
  console.log('Sample:', JSON.stringify({
    name: badges[0].name,
    fills: badges[0].fills,
    cornerRadius: badges[0].cornerRadius,
  }, null, 2));

  console.log('\nDRY-RUN OK');
})().catch((e) => {
  console.error('ERROR:', e.message);
  console.error(e.stack);
  process.exit(1);
});
