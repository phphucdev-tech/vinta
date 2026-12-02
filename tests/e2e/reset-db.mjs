// Runs inside the Playwright webServer command, before the server opens the database.
import fs from "node:fs";
import path from "node:path";

const directory = path.resolve("data", "e2e");
fs.rmSync(directory, { recursive: true, force: true });
fs.mkdirSync(directory, { recursive: true });
