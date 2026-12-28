import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const ignoreDirs = new Set(['.git', 'node_modules', 'dist', '.DS_Store']);
const allowedExt = new Set(['.ts', '.tsx', '.css', '.html', '.json', '.md', '.yml', '.webmanifest', '.svg', '.mjs']);

for (const name of fs.readdirSync(root)) {
  if (name.startsWith('PRISMA_DUMP_') && name.endsWith('.txt')) {
    fs.unlinkSync(path.join(root, name));
  }
}

let output = `# PRISMA v1.0 — ПОЛНЫЙ ДАМП ПРОЕКТА (СОБРАН ${new Date().toISOString()})\n\n`;

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (ignoreDirs.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(root, fullPath);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (allowedExt.has(path.extname(entry.name)) && entry.name !== 'package-lock.json') {
      const content = fs.readFileSync(fullPath, 'utf8');
      output += `\n================================================================================\nFILE: ${relPath}\n================================================================================\n${content}\n`;
    }
  }
}

walk(root);
const outName = 'PRISMA_DUMP_v1_0.txt';
fs.writeFileSync(outName, output, 'utf8');
console.log(`Готово! Файл: ${outName} | Строк: ${output.split('\n').length} | Размер: ${Math.round(output.length / 1024)} КБ`);
