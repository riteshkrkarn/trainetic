// Compatibility entry point for existing MCP client configurations.
import { register } from 'tsx/esm/api';
register();
await import('./mcp.ts');
