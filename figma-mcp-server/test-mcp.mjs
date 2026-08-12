import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const client = new Client({ name: "test", version: "1.0.0" }, { capabilities: {} });
const transport = new StdioClientTransport({
  command: "node",
  args: ["/Users/baptistella/Desktop/Design System/DS-OneBox/figma-mcp-server/server.js"],
});
await client.connect(transport);

console.log("=== TOOLS LIST ===");
const tools = await client.listTools();
for (const t of tools.tools) console.log(" -", t.name);

console.log("\n=== list_themes ===");
const themes = await client.callTool({ name: "list_themes", arguments: {} });
console.log(themes.content[0].text);

console.log("\n=== get_token(primary, 500) ===");
const tok = await client.callTool({ name: "get_token", arguments: { category: "primary", name: "500" } });
console.log(tok.content[0].text);

console.log("\n=== get_token(destructive, 800) ===");
const tok2 = await client.callTool({ name: "get_token", arguments: { category: "destructive", name: "800" } });
console.log(tok2.content[0].text);

console.log("\n=== get_component(Button) ===");
const btn = await client.callTool({ name: "get_component", arguments: { name: "Button" } });
console.log(btn.content[0].text);

console.log("\n=== get_component(Alert) ===");
const al = await client.callTool({ name: "get_component", arguments: { name: "Alert" } });
console.log(al.content[0].text);

console.log("\n=== list_components(FORMS) ===");
const lc = await client.callTool({ name: "list_components", arguments: { capability: "FORMS" } });
console.log(lc.content[0].text);

await client.close();
