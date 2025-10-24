# Framer Colors OKLCH Converter

Convert Framer color tokens from RGB/Display-P3 to OKLCH format and export as CSS custom properties.

## Prerequisites

- Node.js installed
- A Framer project with color tokens

## Usage

### 1. Export your Framer styles

Use the [Styles IO plugin](https://www.framer.com/marketplace/plugins/styles-io/) to export your Framer color tokens as `styles.json`.

### 2. Install dependencies

```bash
npm install
```

### 3. Run the converter

```bash
node convert-to-oklch.js
```

You'll be prompted to enter a CSS variable prefix (default is `t`).

### 4. Output

The script generates `styles-oklch.css` with your colors converted to OKLCH format:

```css
:root {
  --t-text: oklch(18.66% 0 0);
  --t-ui-1: oklch(98.21% 0 0);
  /* ... */
}

.dark {
  --t-text: oklch(100% 0 0);
  --t-ui-1: oklch(22.9% 0 0);
  /* ... */
}
```

## Custom Prefix

When prompted, you can specify any prefix:
- Enter `color` for `--color-text`
- Enter `theme` for `--theme-text`
- Press Enter to use the default `t` for `--t-text`
