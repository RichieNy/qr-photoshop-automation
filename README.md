# QR Photoshop Automation

Batch-generate QR codes from a CSV file and automatically place each QR code into an Adobe Photoshop template.

This is useful for staff badges, event passes, tickets, labels, signs, cards, and other designs that need many unique QR codes.

## Features

- Generate QR codes from a CSV file
- Customize QR size, margin, and colors
- Automatically place each QR code into a Photoshop template
- Batch export finished Photoshop designs
- Progress logging for Photoshop exports
- Uses Node.js and Photoshop ExtendScript

## Folder Structure

```text
qr-photoshop-automation/
├── README.md
├── package.json
├── config.json
├── data/
│   └── codes.csv
├── scripts/
│   ├── generate-qrs.js
│   └── photoshop-batch-export.jsx
├── assets/
│   └── template.psd
├── output/
│   ├── qr-codes/
│   └── exports/
└── .gitignore
```

## Requirements

- Node.js
- npm
- Adobe Photoshop

## Setup

Install dependencies:

```bash
npm install
```

## Configuration

Edit:

```text
config.json
```

Example:

```json
{
  "inputCsv": "data/codes.csv",
  "output": {
    "qrFolder": "output/qr-codes",
    "exportFolder": "output/exports",
    "logFile": "output/export-log.txt"
  },
  "photoshop": {
    "templateFile": "assets/template.psd",
    "placeholderLayerName": "QR_PLACEHOLDER",
    "exportFormat": "png"
  },
  "qr": {
    "width": 1000,
    "margin": 2,
    "errorCorrectionLevel": "H",
    "color": {
      "dark": "#000000",
      "light": "#FFFFFF"
    }
  }
}
```

Important: `config.json` cannot contain comments.

## Add Your Codes

Edit:

```text
data/codes.csv
```

The first line must be:

```csv
code
```

Example:

```csv
code
STAFFRVSEZVDCV
STAFFABC12345
STAFFXYZ67890
```

## Generate QR Codes

Run:

```bash
npm run generate
```

QR code PNGs will be created in:

```text
output/qr-codes/
```

## Customize QR Colors

Edit this section in `config.json`:

```json
"color": {
  "dark": "#000000",
  "light": "#FFFFFF"
}
```

Black QR on white background:

```json
"color": {
  "dark": "#000000",
  "light": "#FFFFFF"
}
```

Dark red QR on white background:

```json
"color": {
  "dark": "#8B0000",
  "light": "#FFFFFF"
}
```

Transparent background:

```json
"color": {
  "dark": "#000000",
  "light": "#00000000"
}
```

For best scanning, use a dark QR code on a light background.

## Prepare the Photoshop Template

Open your Photoshop design.

Place a sample QR code where you want the generated QR codes to appear.

Rename that layer exactly:

```text
QR_PLACEHOLDER
```

Save your Photoshop file as:

```text
assets/template.psd
```

The QR placeholder layer can be inside a normal group or artboard, but it should not be inside a Smart Object.

## Run Photoshop Batch Export

Open Photoshop.

Go to:

```text
File > Scripts > Browse...
```

Select:

```text
scripts/photoshop-batch-export.jsx
```

When prompted, select the main project folder:

```text
qr-photoshop-automation/
```

The Photoshop script will:

1. Read settings from `config.json`
2. Open `assets/template.psd`
3. Find the `QR_PLACEHOLDER` layer
4. Hide the placeholder
5. Place a generated QR code
6. Resize and move it to match the placeholder
7. Export the finished design
8. Repeat for every QR code

Finished designs will export to:

```text
output/exports/
```

## Photoshop Export Log

The Photoshop script writes progress here:

```text
output/export-log.txt
```

This helps you check progress or troubleshoot if Photoshop gets stuck.

## Checking Export Progress

If Finder freezes or you want to check progress from Terminal, run:

```bash
find "./output/exports" -name "*.png" | wc -l
```

To watch the count update live:

```bash
while true; do clear; date; find "./output/exports" -name "*.png" | wc -l; sleep 10; done
```

Press `Control + C` to stop watching.

## Troubleshooting

### Could not find `QR_PLACEHOLDER`

Make sure the layer is named exactly:

```text
QR_PLACEHOLDER
```

No extra spaces.

Also make sure the placeholder is not inside a Smart Object.

If the script cannot find the layer, it creates this debug file on your Desktop:

```text
photoshop_layer_names.txt
```

Open that file to see what Photoshop thinks your layers are named.

### QR codes are not scanning

Use PNG exports.

Use a dark QR code on a light background.

Avoid yellow, light gray, pale red, or inverted QR codes.

### `EISDIR: illegal operation on a directory`

This usually means the script tried to read a folder as if it were a file.

Make sure `config.json` points to the CSV file:

```json
"inputCsv": "data/codes.csv"
```

Not a folder like:

```json
"inputCsv": "output/qr-codes"
```

### No PNG files found

Run the QR generator first:

```bash
npm run generate
```

Then run the Photoshop script again.

## License

MIT