// Debug: testa direto get_token vs getVariantColor
const { MCPClient } = require('./mcp-client');
const { TokenResolver } = require('./token-resolver');

(async () => {
  const mcp = new MCPClient();
  const tokens = new TokenResolver(mcp);

  console.log('--- direto mcp.getToken("primary", "500", "onebox", "light") ---');
  try {
    const t = await mcp.getToken('primary', '500', 'onebox', 'light');
    console.log('OK:', JSON.stringify(t));
  } catch (e) {
    console.log('ERR:', e.message);
  }

  console.log('\n--- via tokens.get("primary", "500", "onebox", "light") ---');
  try {
    const t = await tokens.get('primary', '500', 'onebox', 'light');
    console.log('OK:', JSON.stringify(t));
  } catch (e) {
    console.log('ERR:', e.message);
  }

  console.log('\n--- via tokens.getVariantColor("default", "bg") ---');
  try {
    const t = await tokens.getVariantColor('default', 'bg');
    console.log('OK:', JSON.stringify(t));
  } catch (e) {
    console.log('ERR:', e.message);
  }
})().catch((e) => console.error('FATAL:', e.message));
