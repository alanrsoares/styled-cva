<p align="center">
  <img src="public/styled-cva.svg" alt="styled-cva logo" width="128" height="128" />
</p>

# styled-cva Documentation

The documentation site of styled-cva: [Fumadocs](https://fumadocs.dev) on Next.js. Vercel deploys it.

## Development

To start the development server:

```bash
bun dev
# or from repo root
bun run docs
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build

To build the documentation site:

```bash
bun run build
# or from repo root
bun run docs:build
```

## Start Production Server

To start the production server:

```bash
bun start
# or from repo root
bun run --filter @styled-cva/docs start
```

## Project Structure

- `content/docs/` - The pages, as MDX files. `meta.json` has their order
- `app/` - Next.js routes, layouts and styles
- `lib/` - Site helpers and the MCP server
- `public/` - Static assets
- `source.config.ts` - Fumadocs MDX configuration
- `mdx-components.tsx` - Custom MDX components

## Adding New Pages

1. Add an `.mdx` file with a `title` to `content/docs/`. `content/docs/testing.mdx` becomes `/docs/testing`.
2. Add its name to `content/docs/meta.json`.
3. Add it to `DOCS_PAGES` in `lib/mcp-server.ts`, so that MCP clients see it.

The build typechecks each code block with the `twoslash` flag.

## MCP Docs Server

This documentation site also functions as an HTTP MCP (Model Context Protocol) docs server, making the documentation accessible to AI assistants and other MCP clients.

### Endpoint

The MCP server is available at:

- **Production**: `https://styled-cva.vercel.app/api/mcp`
- **Development**: `http://localhost:3000/api/mcp`

### Available Resources

The server exposes each page in `DOCS_PAGES` (`lib/mcp-server.ts`) as a resource, for example `styled-cva://docs/getting-started`.

### Available Tools

- `list_docs` - List all available documentation pages
- `search_docs` - Search documentation by keyword (requires `query` parameter)

### Usage Example

You can connect to this MCP server from any MCP client. For example, using the MCP SDK:

```typescript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({
  name: "styled-cva-docs-client",
  version: "1.0.0",
});

const transport = new StreamableHTTPClientTransport(
  new URL("https://styled-cva.vercel.app/api/mcp"),
  // Or use 'http://localhost:3000/api/mcp' for local development
);

await client.connect(transport);

// List resources
const resources = await client.listResources();
console.log(resources);

// Read a resource
const content = await client.readResource({
  uri: "styled-cva://docs/introduction",
});
console.log(content);

// List tools
const tools = await client.listTools();
console.log(tools);

// Call a tool
const result = await client.callTool({
  name: "search_docs",
  arguments: { query: "button" },
});
console.log(result);
```
