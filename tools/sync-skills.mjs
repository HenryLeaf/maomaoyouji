#!/usr/bin/env node
// -*- coding: utf-8 -*-
// 强制双向同步技能副本（真身模式：两边都是真实目录，不用软链/联接）
// 仓库根目录 README.md「技能同步」一节是本脚本的对外说明，所有平台 Agent 读 README 后执行本脚本。
//
// 用法：
//   node tools/sync-skills.mjs             # 执行同步
//   node tools/sync-skills.mjs --dry-run   # 只报告，不落盘
//   node tools/sync-skills.mjs --root DIR  # 指定仓库根目录（默认本脚本上一级）
//   node tools/sync-skills.mjs --help
//
// 同步关系：
//   <repo>/skill/  <->  <repo>/.workbuddy/skills/   （WorkBuddy 桌面版）
//   <repo>/skill/  <->  <repo>/.claude/skills/      （Claude Code）
//   .codebuddy/skills/ 是入库的软链，直接指向 skill/，不参与同步
//
// 规则（强制双向，以最近修改为准，无需人工确认）：
//   1. 一边新增文件 -> 复制到另一边；
//   2. 两边都有且内容不同 -> 以修改时间（mtime）较新的一方覆盖较旧的一方；
//      两边都改过且 mtime 完全相同 -> 强制以 skill/ 为准，并在输出里报告冲突；
//   3. 一边删除、另一边自上次同步后未改 -> 同步删除；
//   4. 每个目标各自维护一份 sync-state 哈希清单，互不影响；
//   5. 多轮收敛：某个入口的改动会先回到 skill/，再自动分发给其他入口，直到全部一致。
//
// 新增平台入口：在下面 TARGETS 里加一行即可。
// 只用 Node.js 内置模块，无第三方依赖，Windows / macOS / Linux 通用。

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

// 每个平台入口 = 真实副本目录 + 自己的同步状态文件（均相对仓库根目录）
const TARGETS = [
  { name: "WorkBuddy 桌面版", dir: ".workbuddy/skills", state: ".workbuddy/sync-state.json" },
  { name: "Claude Code", dir: ".claude/skills", state: ".claude/sync-state.json" },
  { name: "通用 .agents（Agent Skills 标准）", dir: ".agents/skills", state: ".agents/sync-state.json" },
];

const IGNORE_NAMES = new Set(["__pycache__", ".DS_Store", "Thumbs.db"]);

const HELP = `强制双向同步技能副本（skill/ 与各平台入口互为真身）

用法:
  node tools/sync-skills.mjs              执行同步
  node tools/sync-skills.mjs --dry-run    只报告，不写入任何文件
  node tools/sync-skills.mjs --root DIR   指定仓库根目录（默认本脚本上一级）
  node tools/sync-skills.mjs --help       显示本帮助

同步目标:
${TARGETS.map((t) => `  skill/  <->  ${t.dir}/   （${t.name}，状态: ${t.state}）`).join("\n")}

规则:
  新增            -> 复制到另一边
  内容不同        -> mtime 较新的一方覆盖较旧的一方
  两边都改且同时  -> 强制以 skill/ 为准并报告冲突
  一边删除        -> 另一边自上次同步未改时同步删除
  多入口          -> 自动多轮同步，直到 skill/ 与所有入口一致
`;

function parseArgs(argv) {
  const opts = { dryRun: false, root: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--root") {
      opts.root = argv[i + 1];
      i += 1;
      if (!opts.root) throw new Error("--root 后面需要跟一个目录路径");
    } else if (a === "--help" || a === "-h") {
      process.stdout.write(HELP);
      process.exit(0);
    } else {
      throw new Error(`未知参数: ${a}（用 --help 查看用法）`);
    }
  }
  return opts;
}

async function sha256(absPath) {
  const h = createHash("sha256");
  h.update(await fs.readFile(absPath));
  return h.digest("hex");
}

// 扫描目录下所有真实文件（跳过软链与忽略项），返回 Map: relPosix -> { abs, mtimeNs, hash? }
async function scan(root) {
  const out = new Map();
  async function walk(dir) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (IGNORE_NAMES.has(ent.name)) continue;
      const abs = path.join(dir, ent.name);
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) {
        await walk(abs);
      } else if (ent.isFile()) {
        const rel = path.relative(root, abs).split(path.sep).join("/");
        const st = await fs.stat(abs, { bigint: true });
        out.set(rel, { abs, mtimeNs: st.mtimeNs });
      }
    }
  }
  await walk(root);
  return out;
}

async function entryHash(entry) {
  if (!entry.hash) entry.hash = await sha256(entry.abs);
  return entry.hash;
}

// 复制文件并保留 mtime（与源文件一致，方便下次按 mtime 判定）
async function copyFilePreserve(srcAbs, dstAbs) {
  await fs.mkdir(path.dirname(dstAbs), { recursive: true });
  await fs.copyFile(srcAbs, dstAbs);
  const st = await fs.stat(srcAbs);
  await fs.utimes(dstAbs, st.atime, st.mtime);
}

async function removeFile(absPath) {
  try {
    await fs.unlink(absPath);
  } catch (err) {
    if (err && err.code !== "ENOENT") throw err;
  }
}

async function readState(statePath) {
  try {
    const parsed = JSON.parse(await fs.readFile(statePath, "utf8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch {
    // 状态文件不存在或损坏时按空状态处理
  }
  return {};
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const root = path.resolve(opts.root ?? path.dirname(HERE));
  const srcRoot = path.join(root, "skill");

  try {
    const st = await fs.stat(srcRoot);
    if (!st.isDirectory()) throw new Error("not a directory");
  } catch {
    console.error(`源目录不存在: ${srcRoot}`);
    return 1;
  }

  if (opts.dryRun) console.log("（dry-run：只报告，不写入任何文件）");

  const targets = TARGETS.map((t) => ({
    ...t,
    dstRoot: path.join(root, t.dir),
    statePath: path.join(root, t.state),
  }));

  // 两侧各有一份内存文件表，同步动作同时改磁盘与内存表，便于多轮收敛与 dry-run 预览
  const skillFiles = await scan(srcRoot);
  const targetFiles = [];
  let states = [];
  for (const t of targets) {
    targetFiles.push(await scan(t.dstRoot));
    states.push(await readState(t.statePath));
  }

  const logsByTarget = targets.map(() => []);
  const conflictSet = new Set();
  let totalActions = 0;

  const maxPasses = targets.length * 2 + 2;
  let lastPassActions = 0;
  for (let pass = 0; pass < maxPasses; pass += 1) {
    let passActions = 0;

    for (let ti = 0; ti < targets.length; ti += 1) {
      const t = targets[ti];
      const log = logsByTarget[ti];
      const prev = states[ti];
      const A = skillFiles;
      const B = targetFiles[ti];
      const rels = [...new Set([...A.keys(), ...B.keys(), ...Object.keys(prev)])].sort();
      const next = {};

      const copyAction = async (rel, fromEntry, fromLabel, toMap, toRoot, toLabel) => {
        const h = await entryHash(fromEntry);
        log.push(`  [${fromLabel} -> ${toLabel}] ${rel}`);
        if (!opts.dryRun) await copyFilePreserve(fromEntry.abs, path.join(toRoot, rel));
        toMap.set(rel, { abs: path.join(toRoot, rel), mtimeNs: fromEntry.mtimeNs, hash: h });
        passActions += 1;
        return h;
      };
      const removeAction = async (rel, map, entry, label) => {
        log.push(`  [${label}] ${rel}`);
        if (!opts.dryRun) await removeFile(entry.abs);
        map.delete(rel);
        passActions += 1;
      };

      for (const rel of rels) {
        const a = A.get(rel);
        const b = B.get(rel);
        const prevHash = Object.prototype.hasOwnProperty.call(prev, rel) ? prev[rel] : undefined;

        if (a && b) {
          const ha = await entryHash(a);
          const hb = await entryHash(b);
          if (ha === hb) {
            next[rel] = ha;
            continue;
          }
          const aChanged = prevHash === undefined || ha !== prevHash;
          const bChanged = prevHash === undefined || hb !== prevHash;
          if (aChanged && !bChanged) {
            next[rel] = await copyAction(rel, a, "skill", B, t.dstRoot, "副本");
          } else if (bChanged && !aChanged) {
            next[rel] = await copyAction(rel, b, "副本", A, srcRoot, "skill");
          } else if (a.mtimeNs > b.mtimeNs) {
            next[rel] = await copyAction(rel, a, "skill", B, t.dstRoot, "副本·较新");
          } else if (b.mtimeNs > a.mtimeNs) {
            next[rel] = await copyAction(rel, b, "副本", A, srcRoot, "skill·较新");
          } else {
            conflictSet.add(rel);
            log.push(`  [冲突·强制以 skill/ 为准] ${rel}（${t.name}）`);
            next[rel] = await copyAction(rel, a, "skill", B, t.dstRoot, "副本·冲突");
          }
        } else if (a && !b) {
          const ha = await entryHash(a);
          if (prevHash !== undefined && ha === prevHash) {
            await removeAction(rel, A, a, "副本删除 -> skill 同步删除");
          } else {
            next[rel] = await copyAction(rel, a, "skill", B, t.dstRoot, "副本·新增");
          }
        } else if (!a && b) {
          const hb = await entryHash(b);
          if (prevHash !== undefined && hb === prevHash) {
            await removeAction(rel, B, b, "skill 删除 -> 副本同步删除");
          } else {
            next[rel] = await copyAction(rel, b, "副本", A, srcRoot, "skill·新增");
          }
        }
      }
      states[ti] = next;
    }

    lastPassActions = passActions;
    totalActions += passActions;
    if (passActions === 0) break;
  }

  // 写同步状态（dry-run 不写）
  if (!opts.dryRun) {
    for (let ti = 0; ti < targets.length; ti += 1) {
      const t = targets[ti];
      const sorted = {};
      for (const k of Object.keys(states[ti]).sort()) sorted[k] = states[ti][k];
      await fs.mkdir(path.dirname(t.statePath), { recursive: true });
      await fs.writeFile(t.statePath, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
    }
  }

  // 输出报告
  for (let ti = 0; ti < targets.length; ti += 1) {
    const t = targets[ti];
    console.log(`\n=== ${t.name}: skill/ <-> ${t.dir}/ ===`);
    if (logsByTarget[ti].length) console.log(logsByTarget[ti].join("\n"));
    else console.log("两边已一致，无需同步。");
  }
  if (conflictSet.size) {
    console.log(`\n冲突（两边同时修改且 mtime 相同，已强制保留 skill/ 原件）: ${[...conflictSet].sort().join(", ")}`);
  }
  if (lastPassActions !== 0) {
    console.log(`\n[警告] 已达最大同步轮数（${maxPasses}）仍未收敛，请检查文件是否被其他程序同时改写。`);
  }
  console.log(`\n完成：共 ${totalActions} 项变更${conflictSet.size ? `，${conflictSet.size} 项冲突` : ""}${opts.dryRun ? "（dry-run 未写入）" : ""}`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err && err.message ? err.message : String(err));
    process.exit(1);
  },
);
