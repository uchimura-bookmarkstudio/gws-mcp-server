const fs = require("fs");
const http = require("http");
const { google } = require("googleapis");
const { execSync } = require("child_process");

const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/presentations",
];

const credsFile = JSON.parse(fs.readFileSync("credentials.json", "utf8"));
const creds = credsFile.installed;
if (!creds) throw new Error("credentials.json must contain { installed: ... }");

const PORT = 17845;
const REDIRECT = `http://localhost:${PORT}`;

const oAuth2Client = new google.auth.OAuth2(
  creds.client_id,
  creds.client_secret,
  REDIRECT
);

const authUrl = oAuth2Client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  scope: SCOPES,
});

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, REDIRECT);
    const code = url.searchParams.get("code");
    if (!code) {
      res.end("No code found. Close this tab and retry.");
      return;
    }
    const { tokens } = await oAuth2Client.getToken(code);
    fs.writeFileSync("token.json", JSON.stringify(tokens, null, 2));
    res.end("OK. token.json written. You can close this tab.");
    server.close();
    console.log("OK: token.json created");
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end("Auth failed. See terminal.");
    server.close();
  }
});

server.listen(PORT, () => {
  console.log("Opening browser for Google consent…");
  console.log(authUrl);
  execSync(`open "${authUrl}"`);
});
