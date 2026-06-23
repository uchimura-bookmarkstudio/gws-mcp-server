# gws-mcp-server

An MCP server that lets AI assistants work with Google Workspace: Sheets, Docs, Slides, and Drive.

This project is a portfolio-ready example of a practical business automation layer. It connects an MCP-compatible AI client to Google Workspace APIs so the assistant can read files, create documents, update spreadsheets, and organize Drive assets through structured tools.

## Why this exists

Many real business workflows still live in spreadsheets, documents, and Drive folders. The goal of this server is to make those workflows accessible to AI assistants without hard-coding every operation into one-off scripts.

Example use cases:

- Generate a weekly report from spreadsheet data and append it to a Google Doc
- Create a new spreadsheet for a project and write structured rows
- Search Drive for source files before drafting a proposal
- Create a Google Slides deck shell from meeting notes
- Copy or move Drive files as part of an approval workflow

## Tools

The server exposes 17 MCP tools.

| Area | Tool | Purpose |
|---|---|---|
| Sheets | `sheets_read` | Read values from a spreadsheet range |
| Sheets | `sheets_write` | Write a 2D value array to a range |
| Sheets | `sheets_append` | Append rows to a sheet |
| Sheets | `sheets_create` | Create a new spreadsheet |
| Sheets | `sheets_get_info` | Inspect sheet names and dimensions |
| Docs | `docs_read` | Read document text |
| Docs | `docs_append_text` | Append text to a document |
| Docs | `docs_create` | Create a new document |
| Slides | `slides_read` | Read slide structure and text |
| Slides | `slides_add_text_slide` | Add a title/body slide |
| Slides | `slides_create` | Create a new presentation |
| Drive | `drive_list` | Search and list Drive files |
| Drive | `drive_read_file` | Read Google Docs, Sheets, Slides, and text files |
| Drive | `drive_get_metadata` | Inspect file metadata |
| Drive | `drive_create_folder` | Create a Drive folder |
| Drive | `drive_move_file` | Move a file to another folder |
| Drive | `drive_copy_file` | Copy a file |
| Drive | `drive_delete_file` | Move a file to trash |

## Tech stack

- Node.js
- [Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [googleapis](https://github.com/googleapis/google-api-nodejs-client)
- [Zod](https://github.com/colinhacks/zod)
- Google OAuth 2.0 desktop app flow

## Setup

### 1. Create Google OAuth credentials

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Enable the APIs you want to use:
   - Google Sheets API
   - Google Docs API
   - Google Slides API
   - Google Drive API
4. Create OAuth 2.0 credentials as a desktop application.
5. Download the credential JSON.
6. Save it as `credentials.json` in this project directory.

`credentials.json` and `token.json` are intentionally ignored by Git.

### 2. Install dependencies

```bash
npm install
```

### 3. Authorize Google Workspace access

```bash
npm run auth
```

The auth script opens a browser, completes OAuth consent, and writes `token.json` locally.

### 4. Add the MCP server to a client

Claude Code:

```bash
claude mcp add gws-mcp -- node /absolute/path/to/gws-mcp-server/mcp-server.js
```

Claude Desktop:

```json
{
  "mcpServers": {
    "gws": {
      "command": "node",
      "args": ["/absolute/path/to/gws-mcp-server/mcp-server.js"]
    }
  }
}
```

## Example prompts

After connecting the server to an MCP client, prompts can reference Google Workspace operations directly:

```text
Find the latest spreadsheet in Drive with "weekly sales" in the name and summarize the first sheet.
```

```text
Create a Google Doc titled "June Operations Summary" and append these bullet points as the first draft.
```

```text
Create a new spreadsheet called "Lead Review Sample" and write columns for company, source, owner, status, and next action.
```

## Security notes

- Do not commit `credentials.json`, `token.json`, OAuth client secrets, refresh tokens, or real customer data.
- Use a dedicated Google Cloud project for development and demos.
- Keep OAuth scopes as narrow as possible for your use case.
- Review Drive file permissions before asking an AI client to read or move files.
- Treat Google document IDs as sensitive when they refer to private workspaces.

## Repository structure

```text
.
├── auth.js          # OAuth flow that creates token.json
├── mcp-server.js    # MCP tool definitions and Google API operations
├── package.json
├── .gitignore
└── README.md
```

## Portfolio angle

This project demonstrates:

- Connecting AI tools to real business systems through MCP
- Designing a small tool surface with typed schemas
- Handling OAuth credentials safely in a local automation workflow
- Turning document/spreadsheet operations into reusable AI-accessible actions

## License

MIT

