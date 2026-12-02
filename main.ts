// boost-x-daily-20261202-0600 — validates the entry files and prints a summary.
// Node 22, stdlib only, no network.
import { readFileSync } from "node:fs";

const PLAY_CODE = "makefun-ribbon-clipper-hazel";
const BASE = new URL(".", import.meta.url);

const postsDoc = JSON.parse(readFileSync(new URL("POSTS.json", BASE), "utf8"));
const pool = JSON.parse(readFileSync(new URL("POOL.json", BASE), "utf8"));

// --- POSTS.json: the entrant's own 4 X posts (same format as boost-x-20261201,
// which submitted with {"posts": [4 @zainalbryan status URLs]}) ---
if (!postsDoc || typeof postsDoc !== "object" || !Array.isArray(postsDoc.posts)) {
  throw new Error('POSTS.json must be an object with a "posts" array');
}
const posts = postsDoc.posts;
if (posts.length !== 4) {
  throw new Error(`POSTS.json must list exactly 4 posts, got ${posts.length}`);
}
const seen = new Set();
for (const [i, url] of posts.entries()) {
  const m = /^https:\/\/x\.com\/zainalbryan\/status\/(\d+)$/.exec(url ?? "");
  if (!m) throw new Error(`POSTS.json entry ${i + 1} is not an @zainalbryan status URL: ${url}`);
  if (seen.has(m[1])) throw new Error(`duplicate post: ${m[1]}`);
  seen.add(m[1]);
}

// --- POOL.json: 8 verified @makefunai pool posts ---
if (!Array.isArray(pool) || pool.length !== 8) {
  throw new Error(`POOL.json must list exactly 8 pool posts, got ${Array.isArray(pool) ? pool.length : "not an array"}`);
}
for (const p of pool) {
  if (p.author !== "@makefunai") throw new Error(`pool post ${p.id} is not by @makefunai`);
}

// --- DRAFTS.md validation (revision 2: drafts are the posted quotes) ---
const draftsMd = readFileSync(new URL("DRAFTS.md", BASE), "utf8");
const blocks = [...draftsMd.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1].trim());
if (blocks.length !== 4) throw new Error(`DRAFTS.md must contain exactly 4 drafts, got ${blocks.length}`);
const headerIds = [...draftsMd.matchAll(/^## Draft \d+ — quote (\d+)/gm)].map((m) => m[1]);
if (headerIds.length !== 4 || new Set(headerIds).size !== 4) {
  throw new Error("DRAFTS.md headers must name 4 distinct target ids");
}
for (const [i, d] of blocks.entries()) {
  if (d.length > 280) throw new Error(`draft ${i + 1} is ${d.length} chars (max 280)`);
  if (!d.includes(PLAY_CODE)) throw new Error(`draft ${i + 1} is missing the play code`);
  if (!d.includes("@makefunai")) throw new Error(`draft ${i + 1} is missing @makefunai`);
  // cross-check: draft i quotes target headerIds[i], which must be a verified pool post
  if (!pool.some((q) => String(q.id) === String(headerIds[i]))) {
    throw new Error(`draft ${i + 1} quotes target ${headerIds[i]}, which is not in POOL.json`);
  }
}

console.log(`posts: ${posts.length} x OK (@zainalbryan status URLs, distinct)`);
console.log(`drafts: ${blocks.length} x OK (each <=280 chars, play code + @makefunai present)`);
console.log("boost-x-daily-20261202-0600 — entry OK");
console.log(`play code: ${PLAY_CODE}`);
console.log(`posts: ${posts.length} (max 4)`);
for (const [i, url] of posts.entries()) console.log(`  - ${url} (quotes ${headerIds[i]})`);
console.log("scoring: 2 pts per repost/quote, 1 pt per like, views tie-break; replies do not count");
console.log("next: submit");
