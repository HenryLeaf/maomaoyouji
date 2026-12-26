#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const roots = ['skill', '.workbuddy/skills', '.claude/skills', '.agents/skills'];
const hash = bytes => bytes === undefined ? null : createHash('sha256').update(bytes).digest('hex');
const read = file => {
  try { return fs.readFileSync(file); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
};
function write(file, bytes) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = path.join(path.dirname(file), '.skill-sync-' + randomUUID());
  fs.writeFileSync(temporary, bytes, { flag: 'wx' });
  fs.renameSync(temporary, file);
}
function scan(dir) {
  const files = new Map();
  if (!fs.existsSync(dir)) return files;
  function walk(directory, prefix = '') {
    for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
      if (['__pycache__', '.DS_Store', 'Thumbs.db'].includes(item.name)) continue;
      const key = prefix + item.name;
      const file = path.join(directory, item.name);
      if (item.isDirectory()) walk(file, key + '/');
      else if (item.isFile()) files.set(key, fs.readFileSync(file));
      else throw new Error('技能目录包含非普通文件 ' + file);
    }
  }
  if (!fs.lstatSync(dir).isDirectory()) throw new Error('技能目录必须是真实目录 ' + dir);
  walk(dir);
  return files;
}
function merge(base, variants) {
  if (!base || variants.some(bytes => !bytes || bytes.includes(0)) || base.includes(0)) return;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-merge-'));
  try {
    const names = ['ours', 'base', 'theirs'].map(name => path.join(dir, name));
    fs.writeFileSync(names[1], base);
    let result = variants[0];
    for (const bytes of variants.slice(1)) {
      fs.writeFileSync(names[0], result);
      fs.writeFileSync(names[2], bytes);
      const merged = spawnSync('git', ['merge-file', '-p', ...names], { maxBuffer: 16 * 1024 * 1024 });
      if (merged.status !== 0) return;
      result = merged.stdout;
    }
    return result;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function synchronize() {
  if (args.includes('--help')) {
    console.log('node tools/sync-skills.mjs [--dry-run] [--root DIR]');
    return;
  }
  const rootIndex = args.indexOf('--root');
  if (rootIndex >= 0 && !args[rootIndex + 1]) throw new Error('--root 需要路径');
  const root = path.resolve(rootIndex < 0 ? path.dirname(fileURLToPath(import.meta.url)) + '/..' : args[rootIndex + 1]);
  const gitdir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: root, encoding: 'utf8' }).trim();
  const store = path.join(gitdir, 'skill-sync');
  const state = read(path.join(store, 'state.json'));
  const baseline = state ? JSON.parse(state) : {};
  const legacy = roots.slice(1).map(dir => state ? {} : JSON.parse(
    read(path.resolve(root, dir, '../sync-state.json')) ?? '{}'));
  const directories = roots.map(dir => path.join(root, dir));
  const available = directories.map(dir => fs.existsSync(dir));
  if (!available[0]) throw new Error('缺少 skill/ 目录');
  const sides = directories.map(scan);
  const keys = new Set([...Object.keys(baseline), ...legacy.flatMap(Object.keys), ...sides.flatMap(side => [...side.keys()])]);
  const plan = [];
  const conflicts = [];
  const dry = args.includes('--dry-run');
  const save = bytes => {
    if (!dry && bytes !== undefined && !fs.existsSync(path.join(store, 'objects', hash(bytes))))
      write(path.join(store, 'objects', hash(bytes)), bytes);
  };
  for (const key of [...keys].sort()) {
    const copies = sides.map(side => side.get(key));
    const hashes = copies.map(hash);
    const old = Object.hasOwn(baseline, key) ? baseline[key] : undefined;
    const previous = legacy.map(record => record[key]).filter(Boolean);
    const common = old ?? (new Set(previous).size === 1 ? previous[0] : undefined);
    const variants = copies.filter((bytes, i) => {
      // Platform directories are rebuildable. Only the canonical tree can request deletion.
      if (!available[i] || (i !== 0 && bytes === undefined)) return false;
      const before = old ?? (i === 0 ? common : legacy[i - 1][key]);
      return hashes[i] !== (before ?? null) && (bytes !== undefined || before !== undefined);
    });
    const distinct = [...new Map(variants.map(bytes => [hash(bytes), bytes])).values()];
    // An old ledger without a shared ancestor cannot authorize an overwrite.
    if (!state && new Set(previous).size > 1 && new Set(hashes.filter(Boolean)).size > 1) {
      conflicts.push(key);
      copies.forEach(save);
      continue;
    }
    let result = distinct.length ? distinct[0] : copies.find(bytes => bytes !== undefined);
    if (distinct.length > 1) {
      result = merge(common ? read(path.join(store, 'objects', common)) : undefined, distinct);
      if (result === undefined) {
        conflicts.push(key);
        copies.forEach(save);
        continue;
      }
    }
    plan.push({ key, copies, hashes, result });
  }
  if (conflicts.length) {
    if (!dry) write(path.join(store, 'conflicts-' + randomUUID() + '.json'), JSON.stringify(
      Object.fromEntries(conflicts.map(key => [key, roots.map((dir, i) => [dir, hash(sides[i].get(key))])])),
      null, 2));
    throw new Error('技能冲突 ' + conflicts.join(', '));
  }
  if (dry) {
    console.log(plan.filter(item => item.hashes.some(value => value !== hash(item.result))).length + ' 个文件待同步');
    return;
  }
  for (const { copies, result } of plan) {
    copies.forEach(save);
    save(result);
  }
  const next = {};
  for (const { key, hashes, result } of plan) {
    if (result !== undefined) next[key] = hash(result);
    directories.forEach((dir, i) => {
      const file = path.join(dir, key);
      if (hash(read(file)) !== hashes[i]) throw new Error('同步期间文件发生变化 ' + file);
      if (hashes[i] === hash(result)) return;
      if (result === undefined) fs.unlinkSync(file);
      else write(file, result);
    });
  }
  const content = JSON.stringify(next, null, 2) + '\n';
  if (state?.toString() !== content) write(path.join(store, 'state.json'), content);
  console.log('OK');
}
try { synchronize(); }
catch (error) { console.error(error.message); process.exitCode = 1; }
