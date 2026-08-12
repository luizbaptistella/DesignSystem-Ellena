// ============================================================
// Token Resolver — converte "primary.500" em HEX via MCP
// ============================================================
// Cache local pra evitar chamadas repetidas.
// ============================================================

class TokenResolver {
  constructor(mcpClient) {
    this.mcp = mcpClient;
    this.cache = new Map();
  }

  _key(category, name, theme, mode) {
    return `${theme}/${mode}/${category}/${name}`;
  }

  /**
   * @param {string} category  — "primary", "destructive", "background", etc
   * @param {string} name      — "500", "100", "foreground"
   * @param {string} theme     — default "onebox"
   * @param {string} mode      — default "light"
   * @returns {Promise<{hex: string, hsl: string}>}
   */
  async get(category, name, theme = 'onebox', mode = 'light') {
    const k = this._key(category, name, theme, mode);
    if (this.cache.has(k)) return this.cache.get(k);

    const token = await this.mcp.getToken(category, name, theme, mode);
    if (token.error) throw new Error(`Token ${category}.${name} not found: ${token.error}`);
    this.cache.set(k, token);
    return token;
  }

  /**
   * Resolve um mapa de tokens de uma vez (batch).
   * @param {Array<{category, name}>} refs
   */
  async resolveBatch(refs) {
    const results = await Promise.all(
      refs.map((r) => this.get(r.category, r.name).catch((e) => ({ error: e.message })))
    );
    return results;
  }

  /**
   * Helper: retorna a cor semântica do variant (button variant → token)
   * Ex: variant=destructive → category=destructive, name=500
   * Para cores "plain" (background, foreground, card, border), usa só category.
   */
  async getVariantColor(variant, role = 'bg', theme = 'onebox', mode = 'light') {
    const map = {
      // Tokens com escala (--primary-500, --destructive-500, etc)
      default: { bg: { category: 'primary', name: '500' }, fg: { category: 'primary', name: 'foreground' } },
      destructive: { bg: { category: 'destructive', name: '500' }, fg: { category: 'destructive', name: 'foreground' } },
      success: { bg: { category: 'success', name: '500' }, fg: { category: 'success', name: 'foreground' } },
      warning: { bg: { category: 'warning', name: '500' }, fg: { category: 'warning', name: 'foreground' } },
      info: { bg: { category: 'info', name: '500' }, fg: { category: 'info', name: 'foreground' } },
      // Tokens "plain" (sem sufixo 500)
      outline: { bg: { category: 'background', name: '' }, fg: { category: 'foreground', name: '' } },
      secondary: { bg: { category: 'secondary', name: '' }, fg: { category: 'secondary-foreground', name: '' } },
      ghost: { bg: null, fg: { category: 'foreground', name: '' } },
      link: { bg: null, fg: { category: 'primary', name: '500' } },
    };
    const m = map[variant] || map.default;
    const ref = m[role];
    if (!ref) return null;
    // Se name='', só usa category (o server tem fallback)
    return this.get(ref.category, ref.name, theme, mode);
  }

  /**
   * Helper: pega um token plain (--background, --foreground, --card, --border)
   * Tenta primeiro com sufixo "500", fallback sem.
   */
  async getPlain(category, theme = 'onebox', mode = 'light') {
    try {
      return await this.get(category, '', theme, mode);
    } catch {
      // fallback: lista e pega o primeiro match
      const r = await this.listTokens(category, theme, mode);
      const firstKey = Object.keys(r.tokens || {}).find((k) => k === category);
      if (firstKey) return { token: firstKey, ...r.tokens[firstKey] };
      throw new Error(`No plain token for '${category}'`);
    }
  }
}

module.exports = { TokenResolver };
