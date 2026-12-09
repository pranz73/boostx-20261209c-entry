// Boost-posts entry program for make.fun (Node 22, standard library only).
// The scored entry is the set of X posts listed in POSTS.json; this program
// validates that list against the bounty's own rules and copies it to the
// output directory, exiting 0. Deterministic: same POSTS.json in, same
// bytes out, no network, no clock.
//
// Rules enforced here, mirroring the bounty text:
//   - 1 to 4 post addresses, each a plain https X status URL;
//   - every address from one X account (the bounty reads one account's
//     posts, so a mixed list could never place);
//   - no address twice, and no status id twice under different spellings
//     (x.com vs twitter.com), which would name one post as two entries.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_URL = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function readPosts(): string[] {
  const parsed: unknown = JSON.parse(readFileSync(join(sourceDir, 'POSTS.json'), 'utf8'));
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    throw new Error('POSTS.json must list between 1 and 4 post addresses');
  }
  return posts as string[];
}

function checkPosts(posts: string[]): void {
  const handles = new Set<string>();
  const statusIds = new Set<string>();
  for (const post of posts) {
    const match = typeof post === 'string' ? POST_URL.exec(post) : null;
    if (!match) {
      throw new Error(`not an X post address: ${String(post)}`);
    }
    handles.add(match[2].toLowerCase());
    if (match[3].length > 1 && match[3].startsWith('0')) {
      throw new Error(`status id ${match[3]} is not written canonically`);
    }
    if (statusIds.has(match[3])) {
      throw new Error(`POSTS.json names status ${match[3]} twice`);
    }
    statusIds.add(match[3]);
  }
  if (handles.size !== 1) {
    throw new Error('POSTS.json must name posts of one X account only');
  }
}

try {
  const posts = readPosts();
  checkPosts(posts);
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(join(sourceDir, 'POSTS.json'), join(outputDir, 'POSTS.json'));
  // Read the copy back: the run only counts when the bytes that land in
  // the output directory are the bytes that were validated.
  const landed = readFileSync(join(outputDir, 'POSTS.json'), 'utf8');
  const sent = readFileSync(join(sourceDir, 'POSTS.json'), 'utf8');
  if (landed !== sent) {
    throw new Error('copied POSTS.json differs from the validated file');
  }
  console.log(`POSTS.json ok: ${posts.length} post(s) copied`);
} catch (err) {
  console.error(`failed to copy POSTS.json: ${(err as Error).message}`);
  process.exit(1);
}
