import * as fs from 'fs';
import * as path from 'path';

function searchDirectory(dir: string, pattern: RegExp, results: string[] = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'dist', 'frontend/dist', '.agent'].includes(entry.name)) continue;
      searchDirectory(fullPath, pattern, results);
    } else if (entry.isFile()) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (pattern.test(content)) {
          results.push(fullPath);
        }
      } catch (e) {}
    }
  }
  return results;
}

const matches = searchDirectory('.', /684\.22/);
console.log('Files containing "684.22":', matches);

const matches684 = searchDirectory('.', /684/);
console.log('Files containing "684":', matches684);
