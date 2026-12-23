// Search local task metadata only. Stored commands are never executed.
import { readFileSync, realpathSync } from "node:fs";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const read = file => readFileSync(file, "utf8").replace(/^\uFEFF/, "");
const norm = s => s.normalize("NFKC").toLowerCase().replace(/\s/gu, "");
class Usage extends Error {}

function query([op, ...args]) {
  const manifest = resolve(root, "agent.json");
  if (realpathSync(manifest) !== manifest) throw Error("Unexpected manifest location");
  const data = JSON.parse(read(manifest));
  const { tasks } = data;
  const ids = new Map(tasks.map(x => [x.id, x]));
  if (!ids.size || ids.size !== tasks.length) throw Error("Invalid task IDs");
  if (op === undefined || (op === "list" && !args.length))
    return {items: tasks.map(({id, title, en, path}) => ({id, title, en, path}))};
  if (op === "search") {
    const words = args.join(" ").split(/\s+/u).map(norm).filter(Boolean);
    if (!words.length || Array.from(words.join("")).length > 160)
      throw new Usage("Use 1–160 search characters");
    return {items: tasks.filter(x => {
      const text = norm([x.id, x.title, x.en, x.path, ...x.tags].join("|"));
      return words.every(w => text.includes(w));
    })};
  }
  if (op === "show" && args.length === 1) {
    const task = ids.get(args[0]);
    if (!task) throw new Usage("Unknown task ID. Run list.");
    if (typeof task.path !== "string" || task.path.includes(":") || task.path.includes(String.fromCharCode(0)) ||
        task.path.includes("\\") ||
        task.path.split("/").some(part => !part || part === "." || part === ".."))
      throw Error("Invalid source path");
    const path = realpathSync(resolve(root, task.path));
    const rel = relative(root, path);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(".." + sep))
      throw Error("Source outside this checkout");
    const lines = read(path).split(/\r?\n/);
    const index = lines.findIndex(line => line.includes(task.anchor));
    if (!task.anchor.trim() || index < 0 || !task.url.endsWith("#L" + (index + 1))) throw Error("Source changed. Recheck the task anchor.");
    return {task, source: {path:task.path, line:index + 1, text:lines[index].trim().slice(0, 300)}, limits:data.limits};
  }
  throw new Usage("Expected list, search <words> or show <id>");
}

try {
  console.log(JSON.stringify({ok:true, ...query(process.argv.slice(2))}));
} catch (e) {
  const usage = e instanceof Usage;
  console.error(JSON.stringify({ok:false, error:usage?e.message:"Check agent.json and its source files."}));
  process.exitCode = usage ? 2 : 1;
}
