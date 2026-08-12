// ============================================================
// Figma Client — REST API wrapper
// ============================================================
// Docs: https://www.figma.com/developers/api
//
// Auth: Header "X-Figma-Token: <token>"
// Endpoints usados:
//   GET  /v1/files/:key                  → metadata
//   POST /v1/files/:key/nodes            → batch create/update
//   GET  /v1/files/:key/styles           → list color/text styles
//   POST /v1/files/:key/comments         → não usado
// ============================================================

const FIGMA_API = 'https://api.figma.com/v1';

class FigmaClient {
  constructor(token, fileKey) {
    this.token = token;
    this.fileKey = fileKey;
  }

  async _request(path, options = {}) {
    const url = `${FIGMA_API}${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        'X-Figma-Token': this.token,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Figma API ${res.status} ${res.statusText}: ${errText}`);
    }
    return res.json();
  }

  async getFile() {
    return this._request(`/files/${this.fileKey}`);
  }

  /**
   * Cria nodes (frames, components, etc) na página raiz do arquivo.
   * @param {Array} nodes  — array de node specs (mesma forma do Figma plugin API)
   * @returns {Promise<Object>}  — { lastModified, nodes: { created: { id, name } } }
   */
  async createNodes(nodes) {
    return this._request(`/files/${this.fileKey}/nodes`, {
      method: 'POST',
      body: JSON.stringify({ nodes }),
    });
  }

  /**
   * Cria componentes via Plugin API (mais poderoso que /nodes).
   * Atenção: precisa de WebSocket channel via plugin Figma rodando.
   * Para POST simples, usamos /nodes.
   */
  async publishLibrary() {
    return this._request(`/files/${this.fileKey}/library`, { method: 'POST' });
  }
}

module.exports = { FigmaClient };
