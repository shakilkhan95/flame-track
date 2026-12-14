import * as nodeModule from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const serverOnlyMarker = pathToFileURL(
  resolve(process.cwd(), "node_modules/next/dist/compiled/server-only/empty.js"),
).href;

function resolveInServerProcess(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    return { url: serverOnlyMarker, format: "module", shortCircuit: true };
  }

  const resolved = nextResolve(specifier, context);
  if (resolved.url.startsWith("file:") && resolved.url.includes("/app/lib/") && resolved.url.endsWith(".js")) {
    return { ...resolved, format: "module" };
  }
  return resolved;
}

if (typeof nodeModule.registerHooks === "function") {
  nodeModule.registerHooks({ resolve: resolveInServerProcess });
} else {
  nodeModule.register("./server-only-loader.mjs", import.meta.url);
}
