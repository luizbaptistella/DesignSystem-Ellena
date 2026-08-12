// ============================================================
// MCP Client — consome nosso DS-OneBox MCP server
// ============================================================
// Usa o supergateway rodando em http://localhost:8765/mcp
// (MCP protocol over Streamable HTTP / SSE)
//
// Reference: https://modelcontextprotocol.io/specification
// ============================================================

const MCP_URL = process.env.MCP_URL || 'http://localhost:8765/mcp';

class MCPClient {
  constructor(url = MCP_URL) {
    this.url = url;
    this.requestId = 0;
  }

  async _request(method, params = {}) {
    this.requestId += 1;
    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: this.requestId,
      method,
      params,
    });

    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body,
    });

    if (!res.ok) {
      throw new Error(`MCP HTTP ${res.status}: ${await res.text()}`);
    }

    // supergateway responde como SSE: "event: message\ndata: {...}\n\n"
    const text = await res.text();
    const dataLine = text.split('\n').find((l) => l.startsWith('data: '));
    if (!dataLine) throw new Error(`MCP no data in response: ${text.slice(0, 200)}`);
    const json = JSON.parse(dataLine.slice(6));
    if (json.error) throw new Error(`MCP error: ${JSON.stringify(json.error)}`);
    return json.result;
  }

  async listTools() {
    return this._request('tools/list');
  }

  async callTool(name, args = {}) {
    return this._request('tools/call', { name, arguments: args });
  }

  // ============ High-level helpers ============

  async listThemes() {
    const r = await this.callTool('list_themes');
    return JSON.parse(r.content[0].text);
  }

  async listComponents(capability) {
    const r = await this.callTool('list_components', capability ? { capability } : {});
    return JSON.parse(r.content[0].text);
  }

  async getComponent(name) {
    const r = await this.callTool('get_component', { name });
    return JSON.parse(r.content[0].text);
  }

  async getToken(category, name, theme = 'onebox', mode = 'light') {
    const r = await this.callTool('get_token', { category, name, theme, mode });
    return JSON.parse(r.content[0].text);
  }

  async listTokens(category, theme = 'onebox', mode = 'light') {
    const r = await this.callTool('list_tokens', { category, theme, mode });
    return JSON.parse(r.content[0].text);
  }

  async getDesignGraph() {
    const r = await this.callTool('get_design_graph');
    return JSON.parse(r.content[0].text);
  }
}

module.exports = { MCPClient };
