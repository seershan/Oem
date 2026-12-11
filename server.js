const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  collectExcelFilesFromDir,
  parseExcelFiles,
  buildExportWorkbookBuffer
} = require('./utils/excelParser');

const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_OEM_DATA_DIR = path.resolve(__dirname, '..', 'oem-data');

app.use(cors());
app.use(express.json({ limit: '50mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', defaultOemDataDir: DEFAULT_OEM_DATA_DIR });
});

app.post('/api/oem/upload', upload.array('files'), (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ message: 'No Excel files were uploaded.' });
    }

    let relativePaths = [];
    if (req.body.relativePaths) {
      try {
        relativePaths = JSON.parse(req.body.relativePaths);
      } catch {
        relativePaths = [];
      }
    }

    const descriptionColumn = req.body.descriptionColumn || 'Description';
    const fileItems = files
      .filter((f) => /\.(xlsx|xls)$/i.test(f.originalname) && !f.originalname.startsWith('~$'))
      .map((f, idx) => ({
        buffer: f.buffer,
        fileName: f.originalname,
        relativePath: relativePaths[idx] || f.originalname
      }));

    if (!fileItems.length) {
      return res.status(400).json({ message: 'No valid .xlsx or .xls files found.' });
    }

    const result = parseExcelFiles(fileItems, descriptionColumn);
    res.json(result);
  } catch (err) {
    console.error('Upload processing error:', err);
    res.status(500).json({ message: 'Failed to process uploaded Excel files.' });
  }
});

app.post('/api/oem/scan-path', (req, res) => {
  try {
    const requestedPath = (req.body.folderPath || '').trim();
    const targetDir = requestedPath ? path.resolve(requestedPath) : DEFAULT_OEM_DATA_DIR;
    const descriptionColumn = req.body.descriptionColumn || 'Description';

    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      return res.status(404).json({
        message: `Folder not found: ${targetDir}`
      });
    }

    const fileItems = collectExcelFilesFromDir(targetDir);
    if (!fileItems.length) {
      return res.status(400).json({
        message: `No .xlsx or .xls files found inside ${targetDir}`
      });
    }

    const result = parseExcelFiles(fileItems, descriptionColumn);
    res.json(result);
  } catch (err) {
    console.error('Scan-path error:', err);
    res.status(500).json({ message: 'Failed to scan folder for Excel files.' });
  }
});

app.post('/api/oem/export', (req, res) => {
  try {
    const groups = req.body.groups || [];
    if (!groups.length) {
      return res.status(400).json({ message: 'No comparison groups to export.' });
    }

    const buffer = buildExportWorkbookBuffer(groups);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="oem-parameter-comparison.xlsx"'
    );
    res.send(buffer);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ message: 'Failed to generate Excel export.' });
  }
});

app.listen(PORT, () => {
  console.log(`OEM Comparator backend running at http://localhost:${PORT}`);
  console.log(`Default OEM data folder: ${DEFAULT_OEM_DATA_DIR}`);
});
