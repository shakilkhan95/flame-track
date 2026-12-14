import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const projectRoot = process.cwd();

export async function resolveModule(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    const serverOnlyMarker = pathToFileURL(
      resolve(projectRoot, "node_modules/next/dist/compiled/server-only/empty.js"),
    ).href;
    return { url: serverOnlyMarker, format: "module", shortCircuit: true };
  }
  const resolved = await nextResolve(specifier, context);
  if (resolved.url.startsWith("file:") && resolved.url.includes("/app/lib/") && resolved.url.endsWith(".js")) {
    return { ...resolved, format: "module" };
  }
  return resolved;
}

export { resolveModule as resolve };
