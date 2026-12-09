import * as fs from 'fs';
import * as path from 'path';

function searchIn(dirs: string[]) {
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir, { recursive: true }) as string[];
    for (const f of files) {
      const full = path.join(dir, f);
      try {
        if (fs.statSync(full).isFile()) {
          const content = fs.readFileSync(full, 'utf8');
          if (content.includes('684.22') || content.includes('684')) {
            console.log(`Found in: ${full}`);
            const lines = content.split('\n');
            lines.forEach((l, i) => {
              if (l.includes('684')) {
                console.log(`  L${i+1}: ${l.trim()}`);
              }
            });
          }
        }
      } catch (e) {}
    }
  }
}

searchIn(['reports', 'exports', '.planning', 'checkpoints', 'src']);
