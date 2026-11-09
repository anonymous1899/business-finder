import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
// Sharp is shipped with the root Next.js install. Run npm ci at the root first.
const requireRoot = createRequire(
  new URL("../../package.json", import.meta.url),
);
const sharp = requireRoot("sharp");
const root = fileURLToPath(new URL("../", import.meta.url));
const icon = await fs.readFile(path.join(root, "resources/icon.svg"));
const android = path.join(root, "android/app/src/main/res");
for (const [density, size] of [
  ["mdpi", 48],
  ["hdpi", 72],
  ["xhdpi", 96],
  ["xxhdpi", 144],
  ["xxxhdpi", 192],
]) {
  for (const name of ["ic_launcher.png", "ic_launcher_round.png"])
    await sharp(icon)
      .resize(size, size)
      .png()
      .toFile(path.join(android, `mipmap-${density}`, name));
  const canvas = Math.round(size * 2.25),
    mark = Math.round(canvas * 0.6);
  await sharp({
    create: {
      width: canvas,
      height: canvas,
      channels: 4,
      background: "#4b50dc",
    },
  })
    .composite([
      {
        input: await sharp(icon).resize(mark, mark).png().toBuffer(),
        gravity: "centre",
      },
    ])
    .png()
    .toFile(path.join(android, `mipmap-${density}/ic_launcher_foreground.png`));
}
for (const folder of await fs.readdir(android)) {
  if (!folder.startsWith("drawable")) continue;
  const file = path.join(android, folder, "splash.png");
  try {
    const { width, height } = await sharp(file).metadata();
    const size = Math.round(Math.min(width, height) * 0.22);
    const buffer = await sharp({
      create: { width, height, channels: 4, background: "#f4f6fa" },
    })
      .composite([
        {
          input: await sharp(icon).resize(size, size).png().toBuffer(),
          gravity: "centre",
        },
      ])
      .png()
      .toBuffer();
    await fs.writeFile(file, buffer);
  } catch (e) {
    if (e.message?.includes("Input file is missing")) continue;
    throw e;
  }
}
await fs.writeFile(
  path.join(android, "values/ic_launcher_background.xml"),
  '<?xml version="1.0" encoding="utf-8"?><resources><color name="ic_launcher_background">#4b50dc</color></resources>',
);
await sharp(icon)
  .flatten({ background: "#4b50dc" })
  .resize(1024, 1024)
  .png()
  .toFile(path.join(root, "resources/app-icon-1024.png"));
console.log(
  "Android icons and splash screens generated; shared 1024px icon ready for Xcode.",
);
