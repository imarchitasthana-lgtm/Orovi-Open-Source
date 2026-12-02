/**
 * Orovi — Marketplace tests (Phase-2 update).
 *
 * Validates the manifest upgrade:
 *   - `permissions` is now a required field on `PluginDefinitionInput`.
 *   - registerWidgetPlugin rejects manifests missing the array.
 *   - getInstalledPlugin returns the manifest for the matching id.
 *   - fingerprint is deterministic for identical definitions.
 */

import { afterEach, describe, expect, it } from "vitest";

import {
  __resetMarketplaceForTests,
  defineWidgetPlugin,
  fingerprintPlugin,
  getInstalledPlugin,
  getMergedRegistry,
  registerWidgetPlugin,
  unregisterWidgetPlugin,
} from "@/lib/widgets/marketplace";
import type { WidgetDefinition } from "@/lib/widgets/registry";

function pluginKind(suffix: string): WidgetDefinition {
  return {
    kind: `ext:${suffix}` as WidgetDefinition["kind"],
    label: `Plugin widget ${suffix}`,
    description: "Test",
    icon: "Box",
    supportedSizes: ["compact", "standard"],
    defaultSize: "compact",
    defaultPriority: "low",
    defaultPosition: { col: 0, width: 6, height: 2 },
    defaultFor: ["custom"],
    keywords: ["plugin", "test"],
  };
}

describe("widgets/marketplace (manifest upgrade)", () => {
  afterEach(() => {
    __resetMarketplaceForTests();
  });

  it("registers a plugin with permissions array", () => {
    const plugin = defineWidgetPlugin({
      id: "test.permissions.a",
      name: "Test A",
      permissions: ["tasks", "journal"],
      widgets: [pluginKind("a")],
    });
    registerWidgetPlugin(plugin);
    const installed = getInstalledPlugin("test.permissions.a");
    expect(installed?.permissions).toEqual(["tasks", "journal"]);
  });

  it("rejects manifests missing permissions array", () => {
    expect(() =>
      // cast: at runtime the input is missing permissions, but TS
      // would refuse; the test exercises the runtime guard.
      registerWidgetPlugin(
        defineWidgetPlugin({
          id: "test.no-permissions",
          name: "Bad",
          permissions: undefined as unknown as readonly never[],
          widgets: [pluginKind("no-permissions")],
        }),
      ),
    ).toThrow();
  });

  it("getInstalledPlugin returns undefined for unknown id", () => {
    expect(getInstalledPlugin("ghost")).toBeUndefined();
  });

  it("uninstall removes the manifest from getInstalledPlugin", () => {
    const plugin = defineWidgetPlugin({
      id: "test.uninstall",
      name: "Test",
      permissions: ["calendar"],
      widgets: [pluginKind("uninstall")],
    });
    registerWidgetPlugin(plugin);
    expect(getInstalledPlugin("test.uninstall")).toBeDefined();
    unregisterWidgetPlugin("test.uninstall");
    expect(getInstalledPlugin("test.uninstall")).toBeUndefined();
    expect(
      getMergedRegistry().some((d) => d.label === "Plugin widget uninstall"),
    ).toBe(false);
  });

  it("fingerprint is deterministic for identical definitions", () => {
    const pluginA = defineWidgetPlugin({
      id: "test.fingerprint",
      name: "Fingerprint",
      permissions: ["tasks"],
      widgets: [pluginKind("fingerprint")],
    });
    const pluginB = defineWidgetPlugin({
      id: "test.fingerprint",
      name: "Fingerprint",
      permissions: ["tasks"],
      widgets: [pluginKind("fingerprint")],
    });
    expect(fingerprintPlugin(pluginA)).toBe(fingerprintPlugin(pluginB));
  });
});
