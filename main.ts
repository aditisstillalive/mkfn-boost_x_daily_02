// boost-x-daily-20261202-0600 entry: validates POSTS.json (my own quote posts of @makefunai's newest posts on X)
// and hands it to the grader unchanged. Node 22, standard library only, no network, no clock: the output is the same
// bytes on every run.
//
// What it checks (hard failures, exit 1):
//   - POSTS.json is a JSON object {"posts": [...]} holding 1 to 4 strings
//   - each string is an X status address: https://x.com/<handle>/status/<id> (also twitter.com, www./mobile.,
//     /i/web/status/<id>; a query or fragment is ignored), id digits only
//   - no post is named twice (compared by status id, whatever form the address takes)
//   - no post is by @makefunai itself (the entry is my posts, never make.fun's)
// What it only warns about (stderr, never fails):
//   - a post whose id dates it outside the bounty window (X ids carry their creation time)
//   - addresses naming different handles (the house wants all posts from one account)
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const BOUNTY = 'boost-x-daily-20261202-0600';
const OPENS_MS = Date.parse('2026-12-02T06:00:00.000Z');
const CLOSES_MS = Date.parse('2026-12-03T06:00:00.000Z');
const MAX_POSTS = 4;
const TWITTER_EPOCH_MS = 1288834974657n; // snowflake epoch: (id >> 22) + epoch = creation time in ms

// https://(www.|mobile.)?(x|twitter).com/<handle>/status/<id> or .../i/web/status/<id>, then optional /, ?query, #frag
const STATUS_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:i\/web|([A-Za-z0-9_]{1,15}))\/status(?:es)?\/(\d{1,20})\/?(?:[?#].*)?$/;

interface ParsedPost {
  url: string;
  handle: string | null; // null for /i/web/status/<id>
  id: string;
  postedAt: string;
  inWindow: boolean;
}

function fail(message: string): never {
  console.error(`POSTS.json refused: ${message}`);
  process.exit(1);
}

function postedAtMs(id: string): number {
  return Number((BigInt(id) >> 22n) + TWITTER_EPOCH_MS);
}

function parsePost(item: unknown, index: number): ParsedPost {
  const where = `posts[${index}]`;
  if (typeof item !== 'string') fail(`${where} is ${JSON.stringify(item)}, not an address string`);
  const url = item.trim();
  const m = STATUS_URL.exec(url);
  if (!m) fail(`${where} "${url}" is not an x.com/<handle>/status/<id> address`);
  const handle = m[1] ?? null;
  const id = m[2].replace(/^0+(?=\d)/, '');
  if (handle !== null && handle.toLowerCase() === 'makefunai') {
    fail(`${where} "${url}" is @makefunai's own post; name your quote of it instead`);
  }
  const ms = postedAtMs(id);
  return { url, handle, id, postedAt: new Date(ms).toISOString(), inWindow: ms >= OPENS_MS && ms < CLOSES_MS };
}

function validate(raw: string): ParsedPost[] {
  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch (err) {
    fail(`not valid JSON (${(err as Error).message})`);
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) fail('the top level must be {"posts": [...]}');
  const posts = (doc as Record<string, unknown>).posts;
  if (!Array.isArray(posts)) fail('"posts" must be a list of addresses (the {"url": ...} form is refused)');
  if (posts.length < 1 || posts.length > MAX_POSTS) fail(`"posts" names ${posts.length} items; it takes 1 to ${MAX_POSTS}`);

  const parsed = posts.map(parsePost);
  const seen = new Map<string, number>();
  parsed.forEach((p, i) => {
    const first = seen.get(p.id);
    if (first !== undefined) fail(`posts[${i}] repeats posts[${first}] (status ${p.id}); each post must be different`);
    seen.set(p.id, i);
  });
  return parsed;
}

function warn(parsed: ParsedPost[]): string[] {
  const warnings: string[] = [];
  for (const [i, p] of parsed.entries()) {
    if (!p.inWindow) {
      warnings.push(`posts[${i}] (${p.id}) dates from ${p.postedAt}, outside ${BOUNTY}'s window; the house refuses it`);
    }
  }
  const handles = new Set(parsed.map((p) => p.handle?.toLowerCase()).filter((h): h is string => !!h));
  if (handles.size > 1) warnings.push(`posts name ${handles.size} handles (${[...handles].join(', ')}); all must be one account`);
  return warnings;
}

const source = join(BOT_DIR, 'POSTS.json');
let raw: string;
try {
  raw = readFileSync(source, 'utf8');
} catch (err) {
  fail(`could not read ${source}: ${(err as Error).message}`);
}

const parsed = validate(raw);
const warnings = warn(parsed);
for (const w of warnings) console.error(`warning: ${w}`);

const report = {
  bounty: BOUNTY,
  window: { opens: new Date(OPENS_MS).toISOString(), closes: new Date(CLOSES_MS).toISOString() },
  posts: parsed,
  warnings,
};

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
writeFileSync(join(OUTPUT_DIR, 'posts.check.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`POSTS.json ok: ${parsed.length} post(s), ${warnings.length} warning(s)`);
