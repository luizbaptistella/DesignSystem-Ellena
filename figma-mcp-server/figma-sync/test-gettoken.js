// Test getToken direto
const { MCPClient } = require('./mcp-client');

(async () => {
  const mcp = new MCPClient();

  console.log('--- list_tokens category=primary (sample) ---');
  const r1 = await mcp.callTool('list_tokens', { category: 'primary' });
  const d1 = JSON.parse(r1.content[0].text);
  console.log('count:', d1.count);
  console.log('keys:', Object.keys(d1.tokens).slice(0, 10));
  console.log('has primary-500:', 'primary-500' in d1.tokens);
  if (d1.tokens['primary-500']) {
    console.log('primary-500:', d1.tokens['primary-500']);
  }

  console.log('\n--- get_token primary 500 ---');
  const r2 = await mcp.callTool('get_token', { category: 'primary', name: '500' });
  const d2 = JSON.parse(r2.content[0].text);
  console.log(JSON.stringify(d2, null, 2));
})().catch((e) => { console.error('ERR:', e.message); process.exit(1); });
