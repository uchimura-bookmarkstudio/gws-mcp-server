# gws-mcp-server

An MCP (Model Context Protocol) server that provides AI assistants with full access to Google Workspace APIs — Sheets, Docs, Slides, and Drive.

Built for use with [Claude Code](https://docs.anthropic.com/en/docs/claude-code), [Claude Desktop](https://claude.ai), and any MCP-compatible client.

## What it does

This server exposes **17 tools** that let AI assistants interact with Google Workspace:

| Service | Tools | Operations |
|---------|-------|------------|
| **Google Sheets** | 5 | Read, write, append, create, get info |
| **Google Docs** | 3 | Read, append text, create |
| **Google Slides** | 3 | Read, add slide, create |
| **Google Drive** | 6 | List, read, metadata, create folder, move, copy, delete |

## Setup

### 1. Get Google OAuth2 credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project and enable the following APIs:
   - Google Sheets API
   - Google Docs API
   - Google Slides API
   - Google Drive API
   - Google Calendar API
   - Gmail API
3. Create OAuth 2.0 credentials (Desktop application)
4. Download the credentials JSON and save as `credentials.json` in this directory

### 2. Install & authenticate

```bash
npm install
npm run auth    # Opens browser for Google OAuth consent
```

### 3. Connect to your MCP client

#### Claude Code

```bash
claude mcp add gws-mcp -- node /path/to/gws-mcp-server/mcp-server.js
```

#### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "gws": {
      "command": "node",
      "args": ["/path/to/gws-mcp-server/mcp-server.js"]
    }
  }
}
```

## Tool reference

### Sheets
- `sheets_read` — Read a range from a spreadsheet
- `sheets_write` — Write values to a range
- `sheets_append` — Append rows
- `sheets_create` — Create a new spreadsheet
- `sheets_get_info` — Get sheet list and properties

### Docs
- `docs_read` — Get document text content
- `docs_append_text` — Append text to a document
- `docs_create` — Create a new document

### Slides
- `slides_read` — Get slide structure and text
- `slides_add_text_slide` — Add a new slide with title/body
- `slides_create` — Create a new presentation

### Drive
- `drive_list` — Search and list files
- `drive_read_file` — Read file content (Docs/Sheets/text/PDF)
- `drive_get_metadata` — Get file details
- `drive_create_folder` — Create a folder
- `drive_move_file` — Move a file between folders
- `drive_copy_file` — Copy a file
- `drive_delete_file` — Move a file to trash

## Tech stack

- [Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk) — MCP server framework
- [googleapis](https://github.com/googleapis/google-api-nodejs-client) — Google APIs client
- [Zod](https://github.com/colinhacks/zod) — Runtime schema validation for tool parameters

## License

MIT
