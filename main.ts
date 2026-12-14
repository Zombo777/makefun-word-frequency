import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TOP_LIMIT = 10;

type WordCount = { word: string; count: number };

function topWords(text: string): string {
  const counts = new Map<string, number>();
  let end = 0;
  while (end < text.length) {
    const start = end;
    let code = text.charCodeAt(end);
    while (code >= 97 && code <= 122) {
      end++;
      code = text.charCodeAt(end);
    }
    if (end > start) {
      const word = text.slice(start, end);
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    end++; // Advance past the separator.
  }

  // Keep the ten leaders in output order so every other entry can be discarded.
  const top: WordCount[] = [];
  counts.forEach((count, word) => {
    const last = top[top.length - 1];
    if (top.length === TOP_LIMIT && (
      count < last.count || (count === last.count && word >= last.word)
    )) {
      return;
    }

    let position = top.length;
    while (position > 0) {
      const previous = top[position - 1];
      if (count < previous.count || (count === previous.count && word >= previous.word)) {
        break;
      }
      position--;
    }

    top.splice(position, 0, { word, count });
    if (top.length > TOP_LIMIT) top.pop();
  });

  return top.map(({ word, count }) => `${word} ${count}\n`).join("");
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(inputDir, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith(".in")) {
    const input = readFileSync(join(inputDir, entry.name), "latin1");
    const output = topWords(input);
    writeFileSync(join(outputDir, entry.name.slice(0, -3) + ".out"), output);
  }
}
