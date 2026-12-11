const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function findDescriptionColumn(headers, requestedColumn) {
  const target = normalizeText(requestedColumn || 'Description');
  const exact = headers.find((h) => normalizeText(h) === target);
  if (exact) return exact;

  const partial = headers.find((h) => normalizeText(h).includes(target));
  return partial || null;
}

function extractOemFromRelativePath(relativePath) {
  const normalized = String(relativePath || '').replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 2];
  }
  return 'Default_OEM';
}

function collectExcelFilesFromDir(rootDir) {
  const results = [];

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (
        entry.isFile() &&
        /\.(xlsx|xls)$/i.test(entry.name) &&
        !entry.name.startsWith('~$')
      ) {
        results.push({
          fullPath,
          relativePath: path.relative(rootDir, fullPath),
          fileName: entry.name
        });
      }
    }
  }

  walk(rootDir);
  return results;
}

function parseExcelFiles(fileItems, descriptionColumn = 'Description') {
  const groupMap = new Map();
  const oemSet = new Set();
  let totalFilesProcessed = 0;

  for (const item of fileItems) {
    const buffer = item.buffer || fs.readFileSync(item.fullPath);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const oemName = extractOemFromRelativePath(item.relativePath || item.fileName);
    let fileHadRows = false;

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
      if (!rows.length) continue;

      const headers = Object.keys(rows[0]);
      const descKey = findDescriptionColumn(headers, descriptionColumn);
      if (!descKey) continue;

      for (const row of rows) {
        const rawDesc = row[descKey];
        if (rawDesc === null || rawDesc === undefined || String(rawDesc).trim() === '') {
          continue;
        }

        fileHadRows = true;
        oemSet.add(oemName);

        const displayDesc = String(rawDesc).trim().replace(/\s+/g, ' ');
        const groupKey = normalizeText(displayDesc);

        if (!groupMap.has(groupKey)) {
          groupMap.set(groupKey, {
            description: displayDesc,
            parameterKeySet: new Set(),
            entries: []
          });
        }

        const group = groupMap.get(groupKey);
        const parameters = {};

        for (const col of headers) {
          if (col === descKey) continue;
          const cleanCol = String(col).trim();
          if (!cleanCol || cleanCol.startsWith('__EMPTY')) continue;

          const val = row[col];
          parameters[cleanCol] = val;
          if (val !== null && val !== undefined && String(val).trim() !== '') {
            group.parameterKeySet.add(cleanCol);
          }
        }

        group.entries.push({
          oem: oemName,
          sourceFile: item.fileName,
          sheetName,
          parameters
        });
      }
    }

    if (fileHadRows) {
      totalFilesProcessed += 1;
    }
  }

  const groups = Array.from(groupMap.values()).map((group) => {
    const parameterKeys = Array.from(group.parameterKeySet);
    const distinctOems = new Set(group.entries.map((e) => e.oem));

    let hasDifferences = false;
    for (const paramKey of parameterKeys) {
      const distinctValues = new Set();
      for (const entry of group.entries) {
        const val = entry.parameters[paramKey];
        if (val !== null && val !== undefined && String(val).trim() !== '') {
          distinctValues.add(String(val).trim());
        }
      }
      if (distinctValues.size > 1) {
        hasDifferences = true;
        break;
      }
    }

    return {
      description: group.description,
      parameterKeys,
      oemCount: distinctOems.size,
      hasDifferences,
      entries: group.entries
    };
  });

  groups.sort((a, b) => {
    if (b.oemCount !== a.oemCount) return b.oemCount - a.oemCount;
    return a.description.localeCompare(b.description);
  });

  return {
    totalFilesProcessed,
    oemsDetected: Array.from(oemSet).sort(),
    groups
  };
}

function buildExportWorkbookBuffer(groups) {
  const oemsSet = new Set();
  for (const g of groups) {
    for (const entry of g.entries || []) {
      oemsSet.add(entry.oem);
    }
  }
  const oems = Array.from(oemsSet).sort();

  const rows = [];
  for (const group of groups) {
    for (const param of group.parameterKeys || []) {
      const row = {
        Description: group.description,
        Parameter: param
      };

      const distinctVals = new Set();
      for (const oem of oems) {
        const matches = (group.entries || []).filter((e) => e.oem === oem);
        const values = matches
          .map((m) => m.parameters?.[param])
          .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');

        const cellText = values.length ? values.join(' | ') : '';
        row[oem] = cellText;
        if (cellText) distinctVals.add(cellText);
      }

      row['Has Differences'] = distinctVals.size > 1 ? 'Yes' : 'No';
      rows.push(row);
    }
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'OEM Comparison');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

module.exports = {
  collectExcelFilesFromDir,
  parseExcelFiles,
  buildExportWorkbookBuffer
};
