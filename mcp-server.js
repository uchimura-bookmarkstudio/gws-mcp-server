#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const { google } = require("googleapis");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");

const DIR = path.dirname(require.main.filename);
const tokenPath = path.join(DIR, "token.json");
const credsPath = path.join(DIR, "credentials.json");

function getAuth() {
  const creds = JSON.parse(fs.readFileSync(credsPath, "utf8")).installed;
  const token = JSON.parse(fs.readFileSync(tokenPath, "utf8"));
  const auth = new google.auth.OAuth2(creds.client_id, creds.client_secret, `http://localhost:17845`);
  auth.setCredentials(token);
  return auth;
}

const server = new McpServer({ name: "gws", version: "1.0.0" });

// ─── Google Sheets ───────────────────────────────────────────

server.tool(
  "sheets_read",
  "Read a specified range from a Google Spreadsheet",
  {
    spreadsheetId: z.string().describe("Spreadsheet ID"),
    range: z.string().describe("e.g. Sheet1!A1:D10"),
  },
  async ({ spreadsheetId, range }) => {
    const sheets = google.sheets({ version: "v4", auth: getAuth() });
    const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });
    return { content: [{ type: "text", text: JSON.stringify(res.data.values ?? [], null, 2) }] };
  }
);

server.tool(
  "sheets_write",
  "Write values to a specified range in a Google Spreadsheet",
  {
    spreadsheetId: z.string().describe("Spreadsheet ID"),
    range: z.string().describe("e.g. Sheet1!A1"),
    values: z.array(z.array(z.string())).describe("2D array [[row1col1, row1col2], [row2col1, ...]]"),
  },
  async ({ spreadsheetId, range, values }) => {
    const sheets = google.sheets({ version: "v4", auth: getAuth() });
    const res = await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: { values },
    });
    return { content: [{ type: "text", text: `Updated: ${res.data.updatedCells} cells` }] };
  }
);

server.tool(
  "sheets_append",
  "Append rows to the end of a Google Spreadsheet",
  {
    spreadsheetId: z.string().describe("Spreadsheet ID"),
    range: z.string().describe("e.g. Sheet1!A:A"),
    values: z.array(z.array(z.string())).describe("Row data to append"),
  },
  async ({ spreadsheetId, range, values }) => {
    const sheets = google.sheets({ version: "v4", auth: getAuth() });
    const res = await sheets.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: { values },
    });
    return { content: [{ type: "text", text: `Appended: ${res.data.updates?.updatedRows ?? 0} rows` }] };
  }
);

server.tool(
  "sheets_create",
  "Create a new Google Spreadsheet",
  {
    title: z.string().describe("Spreadsheet title"),
  },
  async ({ title }) => {
    const sheets = google.sheets({ version: "v4", auth: getAuth() });
    const res = await sheets.spreadsheets.create({ requestBody: { properties: { title } } });
    return { content: [{ type: "text", text: `Created\nID: ${res.data.spreadsheetId}\nURL: ${res.data.spreadsheetUrl}` }] };
  }
);

server.tool(
  "sheets_get_info",
  "Get sheet list and properties of a Google Spreadsheet",
  {
    spreadsheetId: z.string().describe("Spreadsheet ID"),
  },
  async ({ spreadsheetId }) => {
    const sheets = google.sheets({ version: "v4", auth: getAuth() });
    const res = await sheets.spreadsheets.get({ spreadsheetId });
    const info = {
      title: res.data.properties.title,
      sheets: res.data.sheets.map(s => ({ name: s.properties.title, sheetId: s.properties.sheetId, rows: s.properties.gridProperties.rowCount, cols: s.properties.gridProperties.columnCount })),
    };
    return { content: [{ type: "text", text: JSON.stringify(info, null, 2) }] };
  }
);

// ─── Google Docs ─────────────────────────────────────────────

server.tool(
  "docs_read",
  "Get the text content of a Google Document",
  {
    documentId: z.string().describe("Document ID"),
  },
  async ({ documentId }) => {
    const docs = google.docs({ version: "v1", auth: getAuth() });
    const res = await docs.documents.get({ documentId });
    const text = res.data.body.content
      .flatMap(el => el.paragraph?.elements?.map(e => e.textRun?.content ?? "") ?? [])
      .join("");
    return { content: [{ type: "text", text }] };
  }
);

server.tool(
  "docs_append_text",
  "Append text to the end of a Google Document",
  {
    documentId: z.string().describe("Document ID"),
    text: z.string().describe("Text to append"),
  },
  async ({ documentId, text }) => {
    const docs = google.docs({ version: "v1", auth: getAuth() });
    const doc = await docs.documents.get({ documentId });
    const endIndex = doc.data.body.content.at(-1).endIndex - 1;
    await docs.documents.batchUpdate({
      documentId,
      requestBody: {
        requests: [{ insertText: { location: { index: endIndex }, text } }],
      },
    });
    return { content: [{ type: "text", text: "Text appended" }] };
  }
);

server.tool(
  "docs_create",
  "Create a new Google Document",
  {
    title: z.string().describe("Document title"),
    text: z.string().optional().describe("Initial text content (optional)"),
  },
  async ({ title, text }) => {
    const docs = google.docs({ version: "v1", auth: getAuth() });
    const res = await docs.documents.create({ requestBody: { title } });
    const documentId = res.data.documentId;
    if (text) {
      await docs.documents.batchUpdate({
        documentId,
        requestBody: { requests: [{ insertText: { location: { index: 1 }, text } }] },
      });
    }
    return { content: [{ type: "text", text: `Created\nID: ${documentId}\nURL: https://docs.google.com/document/d/${documentId}/edit` }] };
  }
);

// ─── Google Slides ────────────────────────────────────────────

server.tool(
  "slides_read",
  "Get structure and text content of a Google Slides presentation",
  {
    presentationId: z.string().describe("Presentation ID"),
  },
  async ({ presentationId }) => {
    const slides = google.slides({ version: "v1", auth: getAuth() });
    const res = await slides.presentations.get({ presentationId });
    const info = res.data.slides.map((slide, i) => {
      const texts = (slide.pageElements ?? [])
        .flatMap(el => el.shape?.text?.textElements?.map(t => t.textRun?.content ?? "") ?? [])
        .join("").trim();
      return { slide: i + 1, objectId: slide.objectId, text: texts };
    });
    return { content: [{ type: "text", text: JSON.stringify(info, null, 2) }] };
  }
);

server.tool(
  "slides_add_text_slide",
  "Add a new slide with title and body text to a Google Slides presentation",
  {
    presentationId: z.string().describe("Presentation ID"),
    title: z.string().describe("Slide title"),
    body: z.string().optional().describe("Body text (optional)"),
  },
  async ({ presentationId, title, body }) => {
    const slides = google.slides({ version: "v1", auth: getAuth() });
    const slideId = `slide_${Date.now()}`;
    const titleId = `title_${Date.now()}`;
    const bodyId = `body_${Date.now()}`;

    const requests = [
      { createSlide: { objectId: slideId, layoutReference: { predefinedLayout: "TITLE_AND_BODY" } } },
      { createShape: { objectId: titleId, shapeType: "TEXT_BOX", elementProperties: { pageObjectId: slideId, size: { width: { magnitude: 600, unit: "PT" }, height: { magnitude: 80, unit: "PT" } }, transform: { scaleX: 1, scaleY: 1, translateX: 30, translateY: 30, unit: "PT" } } } },
      { insertText: { objectId: titleId, text: title } },
    ];

    if (body) {
      requests.push(
        { createShape: { objectId: bodyId, shapeType: "TEXT_BOX", elementProperties: { pageObjectId: slideId, size: { width: { magnitude: 600, unit: "PT" }, height: { magnitude: 300, unit: "PT" } }, transform: { scaleX: 1, scaleY: 1, translateX: 30, translateY: 130, unit: "PT" } } } },
        { insertText: { objectId: bodyId, text: body } }
      );
    }

    await slides.presentations.batchUpdate({ presentationId, requestBody: { requests } });
    return { content: [{ type: "text", text: `Slide added (ID: ${slideId})` }] };
  }
);

server.tool(
  "slides_create",
  "Create a new Google Slides presentation",
  {
    title: z.string().describe("Presentation title"),
  },
  async ({ title }) => {
    const slides = google.slides({ version: "v1", auth: getAuth() });
    const res = await slides.presentations.create({ requestBody: { title } });
    const id = res.data.presentationId;
    return { content: [{ type: "text", text: `Created\nID: ${id}\nURL: https://docs.google.com/presentation/d/${id}/edit` }] };
  }
);

// ─── Google Drive ─────────────────────────────────────────────

server.tool(
  "drive_list",
  "List files in Google Drive",
  {
    query: z.string().optional().describe("Search query e.g. name contains 'report' or mimeType='application/vnd.google-apps.spreadsheet'"),
    maxResults: z.number().optional().describe("Max results (default 20)"),
  },
  async ({ query, maxResults = 20 }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    const res = await drive.files.list({
      q: query,
      pageSize: maxResults,
      fields: "files(id, name, mimeType, modifiedTime, webViewLink)",
    });
    return { content: [{ type: "text", text: JSON.stringify(res.data.files, null, 2) }] };
  }
);

server.tool(
  "drive_read_file",
  "Read file content from Google Drive (Docs/Sheets/text/PDF)",
  {
    fileId: z.string().describe("File ID"),
  },
  async ({ fileId }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    const meta = await drive.files.get({ fileId, fields: "mimeType, name" });
    const mime = meta.data.mimeType;

    let text;
    if (mime === "application/vnd.google-apps.document") {
      const res = await drive.files.export({ fileId, mimeType: "text/plain" }, { responseType: "text" });
      text = res.data;
    } else if (mime === "application/vnd.google-apps.spreadsheet") {
      const res = await drive.files.export({ fileId, mimeType: "text/csv" }, { responseType: "text" });
      text = res.data;
    } else if (mime === "application/vnd.google-apps.presentation") {
      const res = await drive.files.export({ fileId, mimeType: "text/plain" }, { responseType: "text" });
      text = res.data;
    } else if (mime.startsWith("text/")) {
      const res = await drive.files.get({ fileId, alt: "media" }, { responseType: "text" });
      text = res.data;
    } else {
      text = `Binary file (${mime}) cannot be read directly.`;
    }
    return { content: [{ type: "text", text: String(text) }] };
  }
);

server.tool(
  "drive_get_metadata",
  "Get detailed file metadata from Google Drive",
  {
    fileId: z.string().describe("File ID"),
  },
  async ({ fileId }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    const res = await drive.files.get({
      fileId,
      fields: "id, name, mimeType, size, createdTime, modifiedTime, parents, webViewLink, owners, shared",
    });
    return { content: [{ type: "text", text: JSON.stringify(res.data, null, 2) }] };
  }
);

server.tool(
  "drive_create_folder",
  "Create a folder in Google Drive",
  {
    name: z.string().describe("Folder name"),
    parentId: z.string().optional().describe("Parent folder ID (defaults to My Drive root)"),
  },
  async ({ name, parentId }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    const res = await drive.files.create({
      requestBody: {
        name,
        mimeType: "application/vnd.google-apps.folder",
        parents: parentId ? [parentId] : undefined,
      },
      fields: "id, name, webViewLink",
    });
    return { content: [{ type: "text", text: `Folder created\nID: ${res.data.id}\nURL: ${res.data.webViewLink}` }] };
  }
);

server.tool(
  "drive_move_file",
  "Move a file to a different folder in Google Drive",
  {
    fileId: z.string().describe("File ID to move"),
    newParentId: z.string().describe("Destination folder ID"),
  },
  async ({ fileId, newParentId }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    const file = await drive.files.get({ fileId, fields: "parents" });
    const previousParents = (file.data.parents ?? []).join(",");
    await drive.files.update({
      fileId,
      addParents: newParentId,
      removeParents: previousParents,
      fields: "id, parents",
    });
    return { content: [{ type: "text", text: `Moved: ${fileId} → folder ${newParentId}` }] };
  }
);

server.tool(
  "drive_copy_file",
  "Copy a file in Google Drive",
  {
    fileId: z.string().describe("Source file ID"),
    newName: z.string().optional().describe("New file name (optional)"),
    parentId: z.string().optional().describe("Destination folder ID (optional)"),
  },
  async ({ fileId, newName, parentId }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    const body = {};
    if (newName) body.name = newName;
    if (parentId) body.parents = [parentId];
    const res = await drive.files.copy({
      fileId,
      requestBody: body,
      fields: "id, name, webViewLink",
    });
    return { content: [{ type: "text", text: `Copied\nName: ${res.data.name}\nID: ${res.data.id}\nURL: ${res.data.webViewLink}` }] };
  }
);

server.tool(
  "drive_delete_file",
  "Move a file to trash in Google Drive",
  {
    fileId: z.string().describe("File ID to delete"),
  },
  async ({ fileId }) => {
    const drive = google.drive({ version: "v3", auth: getAuth() });
    await drive.files.update({ fileId, requestBody: { trashed: true } });
    return { content: [{ type: "text", text: `Moved to trash: ${fileId}` }] };
  }
);

// ─── Start ──────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(e => { console.error(e); process.exit(1); });
