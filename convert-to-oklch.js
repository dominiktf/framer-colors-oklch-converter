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

// Function to convert name to CSS variable format
function toVarName(name) {
  const varName = name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[()]/g, '');
  return `--${prefix}-${varName}`;
}

// Sort colors alphabetically by name
const sortedColors = [...stylesData.colors].sort((a, b) =>
  a.name.localeCompare(b.name)
);

// Process all colors and generate CSS
let cssOutput = ':root {\n';

// Add light mode colors
sortedColors.forEach(color => {
  if (color.light) {
    const varName = toVarName(color.name);
    const oklchColor = convertToOklch(color.light);
    cssOutput += `  ${varName}: ${oklchColor};\n`;
  }
});

cssOutput += '}\n\n.dark {\n';

// Add dark mode colors
sortedColors.forEach(color => {
  if (color.dark) {
    const varName = toVarName(color.name);
    const oklchColor = convertToOklch(color.dark);
    cssOutput += `  ${varName}: ${oklchColor};\n`;
  }
});

cssOutput += '}\n';

// Write to CSS file
writeFileSync('./styles-oklch.css', cssOutput, 'utf-8');

console.log('✓ Conversion complete! Output written to styles-oklch.css');
console.log(`  Converted ${stylesData.colors.length} color tokens`);
