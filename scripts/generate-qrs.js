const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");

const projectRoot = path.join(__dirname, "..");
const configPath = path.join(projectRoot, "config.json");

function loadConfig() {
  if (!fs.existsSync(configPath)) {
    throw new Error(`Could not find config.json: ${configPath}`);
  }

  return JSON.parse(fs.readFileSync(configPath, "utf8"));
}

const config = loadConfig();

const csvPath = path.join(projectRoot, config.inputCsv);
const outputFolder = path.join(projectRoot, config.output.qrFolder);

function ensureFolderExists(folderPath) {
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }
}

function getCodesFromCsv(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Could not find CSV file: ${filePath}`);
  }

  const csv = fs.readFileSync(filePath, "utf8").trim();

  if (!csv) {
    throw new Error("CSV file is empty.");
  }

  const lines = csv.split(/\r?\n/);
  const header = lines[0].trim().toLowerCase();

  if (header !== "code") {
    throw new Error("The first line of your CSV must be: code");
  }

  return lines
    .slice(1)
    .map(line => line.trim())
    .filter(Boolean);
}

function makeSafeFileName(value) {
  return value.replace(/[\/\\:*?"<>|]/g, "_");
}

async function generateQrCode(code) {
  const safeFileName = makeSafeFileName(code);
  const outputPath = path.join(outputFolder, `${safeFileName}.png`);

  await QRCode.toFile(outputPath, code, {
    errorCorrectionLevel: config.qr.errorCorrectionLevel,
    type: config.qr.type,
    margin: config.qr.margin,
    width: config.qr.width,
    color: config.qr.color
  });

  return outputPath;
}

async function main() {
  try {
    ensureFolderExists(outputFolder);

    const codes = getCodesFromCsv(csvPath);

    console.log(`Found ${codes.length} code(s).`);
    console.log("Generating QR codes...\n");

    for (let i = 0; i < codes.length; i++) {
      const code = codes[i];

      await generateQrCode(code);

      console.log(`[${i + 1}/${codes.length}] Created QR: ${code}`);
    }

    console.log("\nDone! QR codes saved to:");
    console.log(outputFolder);
  } catch (error) {
    console.error("\nSomething went wrong:");
    console.error(error.message);
    process.exit(1);
  }
}

main();