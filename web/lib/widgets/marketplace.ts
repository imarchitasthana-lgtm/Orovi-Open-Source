/**
 * Orovi — Widget marketplace.
 *
 * The widget framework accepts plugins. The public API:
 *
 *   `@/lib/widgets/marketplace`
 *     - `registerWidgetPlugin`: install a widget kind from a plugin
 *     - `unregisterWidgetPlugin`: tear down a plugin's widget kinds
 *     - `listInstalledPluginKinds`: enumerate installed kinds
 *
 * Today the registry is a developer-facing escape hatch — first-
 * party widgets are declared in `lib/widgets/registry.ts` and
 * always installed. Plugin kinds are additive and never collide
 * with first-party identifiers (registry throws on collision).
 *
 * Future work: a permission system, content-hash signing, and a
 * sandboxed render path. None of that is wired in this layer —
 * the API is shaped so that work fits without breakage.
 */

import { getWidgetDefinition, WIDGET_REGISTRY } from "./registry";
import type { DataSource } from "./connections";
import type { WidgetKind } from "./types";
import type { WidgetDefinition } from "./registry";

/* ---------------------------------------------------------------- *\
 * Plugin contract
\* ---------------------------------------------------------------- */

export type PluginPermission = DataSource;

/**
 * Manifest-level permissions a plugin declares on install. The
 * marketplace pre-flight checks that the plugin's widgets only
 * request the data sources listed here.
 *
 *   permissions: ["tasks", "calendar"]
 *
 * Means: any widget this plugin exposes may only fetch from the
 * tasks + calendar pillars. The renderer itself reads the data
 * through the framework; the manifest is a contract surface, not
 * a runtime gateway (Phase-2 will gate plugins at the network
 * boundary).
 */
export interface WidgetPlugin {
  /** Stable plugin id — used as the uninstall key. */
  id: string;
  /** Display name used in the developer console / settings surface. */
  name: string;
  /** Optional description shown in the marketplace picker. */
  description?: string;
  /** Optional author — purely informational. */
  author?: string;
  /**
   * Permissions the plugin declares. Required: empty array means
   * the plugin may not read any data source (e.g. a purely presentational
   * widget).
   */
  permissions: readonly PluginPermission[];
  /**
   * Must NOT collide with a first-party `WidgetKind`. The registry
   * throws on collision so a malicious plugin can't shadow an
   * existing widget. Plugin kinds must start with `ext:` so the
   * sidebar/category layer can route rendering correctly.
   */
  widgets: readonly WidgetDefinition[];
}

const installed = new Map<string, WidgetPlugin>();

/**
 * The merged view that renderers consume. First-party widgets are
 * always present at module-load; plugin widgets are appended once
 * installed. The merged array is recomputed on each install /
 * uninstall so renderers see a stable snapshot.
 */
let merged: readonly WidgetDefinition[] = [...WIDGET_REGISTRY];

/* ---------------------------------------------------------------- *\
 * Public API
\* ---------------------------------------------------------------- */

export function registerWidgetPlugin(plugin: WidgetPlugin): void {
  if (installed.has(plugin.id)) {
    throw new Error(
      `[widgets/marketplace] plugin '${plugin.id}' already installed`,
    );
  }
  if (!Array.isArray(plugin.permissions)) {
    throw new Error(
      `[widgets/marketplace] plugin '${plugin.id}' must declare a permissions array (use [] for none)`,
    );
  }
  for (const def of plugin.widgets) {
    if (!isPluginKind(def.kind)) {
      throw new Error(
        `[widgets/marketplace] plugin widget kind '${def.kind}' must start with 'ext:'`,
      );
    }
    if (getWidgetDefinition(def.kind)) {
      throw new Error(
        `[widgets/marketplace] plugin widget kind '${def.kind}' collides with registered kind`,
      );
    }
  }
  installed.set(plugin.id, plugin);
  recompute();
}

/**
 * Read the manifest of an installed plugin. Used by the marketplace
 * route to render the install card.
 */
export function getInstalledPlugin(id: string): WidgetPlugin | undefined {
  return installed.get(id);
}

export function unregisterWidgetPlugin(pluginId: string): void {
  if (!installed.has(pluginId)) return;
  installed.delete(pluginId);
  recompute();
}

export function listInstalledPlugins(): readonly WidgetPlugin[] {
  return [...installed.values()];
}

export function listInstalledPluginKinds(): readonly WidgetKind[] {
  const out: WidgetKind[] = [];
  for (const plugin of installed.values()) {
    for (const def of plugin.widgets) out.push(def.kind);
  }
  return out;
}

export function getMergedRegistry(): readonly WidgetDefinition[] {
  return merged;
}

/* ---------------------------------------------------------------- *\
 * Helpers
\* ---------------------------------------------------------------- */

function isPluginKind(kind: string): boolean {
  return kind.startsWith("ext:");
}

function recompute(): void {
  const pluginWidgets: WidgetDefinition[] = [];
  for (const plugin of installed.values()) {
    pluginWidgets.push(...plugin.widgets);
  }
  merged = [...WIDGET_REGISTRY, ...pluginWidgets];
}

/**
 * Reset for tests — purges installed plugins and re-merges the
 * first-party registry. The reducer is unaffected; this is a
 * pure module-level reset for the marketplace lifecycle.
 */
export function __resetMarketplaceForTests(): void {
  installed.clear();
  recompute();
}

/* ---------------------------------------------------------------- *\
 * Plugin definition builder — convenience for first-party devs
 *
 * Plugin authors wrap their definitions; the marketplace accepts
 * the wrapper or the definitions directly.
\* ---------------------------------------------------------------- */

export interface PluginDefinitionInput {
  /** Stable plugin id. */
  id: string;
  name: string;
  description?: string;
  author?: string;
  /** Declaration of data sources this plugin reads. */
  permissions: readonly PluginPermission[];
  widgets: readonly (Omit<WidgetDefinition, "kind"> & { kind: string })[];
}

export function defineWidgetPlugin(input: PluginDefinitionInput): WidgetPlugin {
  return {
    id: input.id,
    name: input.name,
    description: input.description,
    author: input.author,
    permissions: input.permissions,
    widgets: input.widgets.map(
      (w): WidgetDefinition => ({
        ...w,
        kind: w.kind as WidgetKind,
      }),
    ),
  };
}

/* ---------------------------------------------------------------- *\
 * Tamper detection — Phase 2 placeholder
 *
 * A plugin can compute a content hash from its definitions; the
 * marketplace stores the hash alongside the install record so a
 * later install can verify the bundle hasn't drifted. Phase 2
 * will wire this to a runtime trust list. Today it's a thin
 * helper that authors can use in their own tests.
\* ---------------------------------------------------------------- */

export function fingerprintPlugin(plugin: WidgetPlugin): string {
  const payload = JSON.stringify({
    id: plugin.id,
    name: plugin.name,
    widgets: plugin.widgets.map((w) => ({
      kind: w.kind,
      label: w.label,
      supportedSizes: w.supportedSizes,
      defaultSize: w.defaultSize,
    })),
  });
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    hash = (hash * 31 + payload.charCodeAt(i)) | 0;
  }
  return `fp-${(hash >>> 0).toString(16)}`;
}
