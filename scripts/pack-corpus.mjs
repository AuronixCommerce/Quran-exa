// Compress the built corpus into data/corpus. The server reads these files
// directly; they are never downloaded whole by a visitor.
import { brotliCompress, constants } from "node:zlib";
import { promisify } from "node:util";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

const from = process.argv[2];
if (!from) throw Error("Pass the folder that build-corpus.py wrote");
const to = join(process.cwd(), "data", "corpus");
const pack = promisify(brotliCompress);
const files = (await readdir(from, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name.endsWith(".json"))
  .map((f) => join(f.parentPath, f.name));
await rm(to, { recursive: true, force: true });
let before = 0,
  after = 0;
const queue = [...files];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let file = queue.pop(); file; file = queue.pop()) {
      const raw = await readFile(file);
      const small = await pack(raw, {
        params: {
          [constants.BROTLI_PARAM_QUALITY]: 11,
          [constants.BROTLI_PARAM_LGWIN]: 22,
          [constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
        },
      });
      const target = join(to, relative(from, file) + ".br");
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, small);
      before += raw.length;
      after += small.length;
    }
  }),
);
console.log(
  `${files.length} files, ${(before / 1e6).toFixed(1)} MB → ${(after / 1e6).toFixed(1)} MB`,
);
