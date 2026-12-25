// Entry program for boost-x-daily-20261225-2000 (Node 22, standard library only).
// Loads POSTS.json from the repository root, checks that it holds 1 to 4 X post
// addresses (list form, one entry per post id), and writes the cleaned list to
// the output directory. Exits 0 when the list is ready for the house to read.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

type PostList = { posts: string[] };

const ADDRESS =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}|i\/web)\/status\/(\d{1,25})(?:[/?#].*)?$/i;

function reject(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

function parsePostList(raw: string): PostList {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    reject(`not valid JSON (${(err as Error).message})`);
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    reject('top level must be an object holding a posts array');
  }
  const list = (data as Record<string, unknown>).posts;
  if (!Array.isArray(list)) {
    reject('posts must be an array');
  }
  if (list.length < 1 || list.length > 4) {
    reject(`posts must hold 1 to 4 addresses, found ${list.length}`);
  }
  const posts: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') {
      reject('every post must be a string address');
    }
    const address = item.trim();
    const hit = ADDRESS.exec(address);
    if (!hit) {
      reject(`not an X post address: ${address}`);
    }
    posts.push(address);
  }
  return { posts };
}

function main(): void {
  const source = join(REPO_DIR, 'POSTS.json');
  let raw: string;
  try {
    raw = readFileSync(source, 'utf8');
  } catch (err) {
    reject(`cannot read ${source} (${(err as Error).message})`);
  }
  const list = parsePostList(raw);
  const target = join(OUT_DIR, 'POSTS.json');
  try {
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(target, `${JSON.stringify(list, null, 2)}\n`, 'utf8');
  } catch (err) {
    reject(`cannot write ${target} (${(err as Error).message})`);
  }
  console.log(`wrote ${list.posts.length} post address(es) to ${target}`);
}

main();
