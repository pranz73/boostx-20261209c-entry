// Boost-posts entry program for make.fun (Node 22, standard library only).
// The scored entry is the set of X posts listed in POSTS.json; this program
// only validates that list and copies it to the output directory, exiting 0.
// Deterministic: same POSTS.json in, same bytes out, no network, no clock.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_URL = /^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;

try {
  const parsed: unknown = JSON.parse(readFileSync(join(sourceDir, 'POSTS.json'), 'utf8'));
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    throw new Error('POSTS.json must list between 1 and 4 post addresses');
  }
  for (const post of posts) {
    if (typeof post !== 'string' || !POST_URL.test(post)) {
      throw new Error(`not an X post address: ${String(post)}`);
    }
  }
  if (new Set(posts).size !== posts.length) {
    throw new Error('POSTS.json lists the same post twice');
  }
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(join(sourceDir, 'POSTS.json'), join(outputDir, 'POSTS.json'));
} catch (err) {
  console.error(`failed to copy POSTS.json: ${(err as Error).message}`);
  process.exit(1);
}
