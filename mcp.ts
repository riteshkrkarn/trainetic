import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { createMcpServer } from './server/mcp-server.ts';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const store = await import('./store.ts');
await createMcpServer(store, true).connect(new StdioServerTransport());
