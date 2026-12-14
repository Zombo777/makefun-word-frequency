import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Frequency = { word: string; count: number };

function compare(left: Frequency, right: Frequency): number {
  if (left.count !== right.count) return right.count - left.count;
  return left.word < right.word ? -1 : Number(left.word > right.word);
}

function summarize(text: Buffer): string {
  const alphabetSize = 26;
  const pairCount = alphabetSize ** 2;
  const shortCounts = new Uint32Array(alphabetSize + pairCount + alphabetSize ** 3);
  const longCounts = new Map<string, number>();

  let end = 0;
  while (end < text.length) {
    if (text[end] <= 32) {
      end++;
      continue;
    }

    const start = end++;
    while (end < text.length && text[end] > 32) end++;

    const first = text[start] - 97;
    const length = end - start;
    if (length === 1) {
      shortCounts[first]++;
    } else if (length === 2) {
      shortCounts[alphabetSize + first * alphabetSize + text[start + 1] - 97]++;
    } else if (length === 3) {
      const pair = first * alphabetSize + text[start + 1] - 97;
      shortCounts[alphabetSize + pairCount + pair * alphabetSize + text[start + 2] - 97]++;
    } else {
      const word = text.toString('latin1', start, end);
      longCounts.set(word, (longCounts.get(word) ?? 0) + 1);
    }
  }

  const best: Frequency[] = [];
  function offer(word: string, count: number) {
    if (best.length === 10) {
      const last = best[9];
      if (count < last.count || (count === last.count && word >= last.word)) return;
      best.pop();
    }

    const candidate = { word, count };
    let index = best.length;
    while (index > 0 && compare(candidate, best[index - 1]) < 0) {
      best[index] = best[index - 1];
      index--;
    }
    best[index] = candidate;
  }

  for (let index = 0; index < shortCounts.length; index++) {
    const count = shortCounts[index];
    if (count === 0) continue;

    if (index < alphabetSize) {
      offer(String.fromCharCode(97 + index), count);
    } else if (index < alphabetSize + pairCount) {
      const code = index - alphabetSize;
      offer(String.fromCharCode(97 + Math.floor(code / alphabetSize), 97 + code % alphabetSize), count);
    } else {
      const code = index - alphabetSize - pairCount;
      offer(String.fromCharCode(
        97 + Math.floor(code / pairCount),
        97 + Math.floor(code / alphabetSize) % alphabetSize,
        97 + code % alphabetSize,
      ), count);
    }
  }
  for (const [word, count] of longCounts) offer(word, count);

  return best.length === 0 ? '' : best.map(({ word, count }) => `${word} ${count}\n`).join('');
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const name of readdirSync(inputDir)) {
  if (!name.endsWith('.in')) continue;
  const result = summarize(readFileSync(join(inputDir, name)));
  writeFileSync(join(outputDir, `${name.slice(0, -3)}.out`), result);
}
