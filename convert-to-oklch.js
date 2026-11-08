import { readFileSync, writeFileSync } from 'fs';
import { parse, formatCss, converter } from 'culori';
import * as readline from 'readline';

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Function to prompt for prefix
function askForPrefix() {
  return new Promise((resolve) => {
    rl.question('Enter CSS variable prefix (default: t): ', (answer) => {
      rl.close();
      resolve(answer.trim() || 't');
    });
  });
}

const prefix = await askForPrefix();
console.log(`Using prefix: "${prefix}"\n`);

// Read the styles.json file
const stylesData = JSON.parse(readFileSync('./styles.json', 'utf-8'));

// Create converter to OKLCH
const toOklch = converter('oklch');

// Function to convert a color string to OKLCH
function convertToOklch(colorString) {
  if (!colorString || colorString === null) {
    return null;
  }

  // Parse the color (handles rgb, display-p3, etc.)
  const parsed = parse(colorString);

  if (!parsed) {
    console.warn(`Could not parse color: ${colorString}`);
    return colorString;
  }

  // Convert to OKLCH
  const oklch = toOklch(parsed);

  // Round values for cleaner output
  const rounded = {
    ...oklch,
    l: Math.round(oklch.l * 10000) / 10000, // lightness to 4 decimals (percentage)
    c: Math.round(oklch.c * 10000) / 10000, // chroma to 4 decimals
    h: oklch.h !== undefined ? Math.round(oklch.h * 100) / 100 : undefined // hue to 2 decimals
  };

  // Format as CSS string
  return formatCss(rounded);
}

// Slugify a name: lowercase, spaces to hyphens, drop parentheses
function slugify(name) {
  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[()]/g, '');
}

// Function to convert name to CSS variable format
function toVarName(name) {
  return `--${prefix}-${slugify(name)}`;
}

// Derive the collection from a color's path, e.g. "/Web App/Text" -> "Web App"
function collectionOf(color) {
  const segments = (color.path || '').split('/').filter(Boolean);
  return segments.length > 1 ? segments[0] : 'styles';
}

// Group colors by collection so each collection gets its own file.
// Colors are namespaced per collection, which also avoids name collisions
// between collections that reuse the same token names (e.g. "Text", "Page").
const groups = new Map();
for (const color of stylesData.colors) {
  const collection = collectionOf(color);
  if (!groups.has(collection)) groups.set(collection, []);
  groups.get(collection).push(color);
}

let filesWritten = 0;

for (const [collection, colors] of groups) {
  const sortedColors = [...colors].sort((a, b) => a.name.localeCompare(b.name));

  // Light mode
  let cssOutput = ':root {\n';
  sortedColors.forEach(color => {
    if (color.light) {
      cssOutput += `  ${toVarName(color.name)}: ${convertToOklch(color.light)};\n`;
    }
  });
  cssOutput += '}\n';

  // Dark mode (only if this collection has any dark values)
  if (sortedColors.some(color => color.dark)) {
    cssOutput += '\n.dark {\n';
    sortedColors.forEach(color => {
      if (color.dark) {
        cssOutput += `  ${toVarName(color.name)}: ${convertToOklch(color.dark)};\n`;
      }
    });
    cssOutput += '}\n';
  }

  const fileName = `styles-${slugify(collection)}-oklch.css`;
  writeFileSync(`./${fileName}`, cssOutput, 'utf-8');
  console.log(`✓ ${fileName} — ${colors.length} color tokens`);
  filesWritten++;
}

console.log(`\n✓ Conversion complete! Wrote ${filesWritten} file(s) from ${stylesData.colors.length} color tokens`);
