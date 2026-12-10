// Writes a light-theme copy (name-light.svg) of each dark SVG given, by swapping colors.
// Usage: node .github/scripts/light.mjs profile/card.svg profile/contributions.svg
import { readFileSync, writeFileSync } from "node:fs";

const LIGHT = {
  "#161616": "#FFFFFF", "#050505": "#F4F4F5", // card background gradient
  "#262626": "#E4E4E7", // border, divider
  "#FAFAFA": "#18181B", "#E5E5E5": "#27272A", "#A3A3A3": "#52525B", "#737373": "#71717A", // text
  "#F97316": "#C2410C", // accent, darker so it reads on white
  "#1C1C1C": "#EDEDED", "#4A2410": "#FED7AA", "#8A3E12": "#FDBA74", "#C2560F": "#F97316", // graph levels
};

for (const file of process.argv.slice(2)) {
  const svg = readFileSync(file, "utf8").replace(/#[0-9A-F]{6}/gi, (c) => LIGHT[c.toUpperCase()] ?? c);
  writeFileSync(file.replace(/\.svg$/, "-light.svg"), svg);
}
