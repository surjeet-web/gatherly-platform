import { describe, expect, it } from "vitest";
import catalog from "../design-system/screen-catalog.json";
import components from "../design-system/component-registry.json";

const screens = catalog.screens.map((screen) => ({
  ...catalog.defaults,
  ...screen,
}));

describe("design catalog", () => {
  it("contains the documented screens", () =>
    expect(screens.length).toBeGreaterThanOrEqual(100));

  it("uses unique screen IDs", () =>
    expect(new Set(screens.map((screen) => screen.id)).size).toBe(screens.length));

  it("covers the required base states", () => {
    for (const screen of screens) {
      const states = screen.states.map((state) => state.id);
      for (const required of ["default", "loading", "empty", "error", "offline"]) {
        expect(states).toContain(required);
      }
    }
  });

  it("ties every screen to shared components", () =>
    expect(screens.every((screen) => screen.components.length > 0)).toBe(true));

  it("names all three signature motions", () =>
    expect(catalog.meta.motionSignatures).toEqual([
      "The Reveal",
      "The Seal",
      "The Curtain",
    ]));

  it("registers shared component contracts", () =>
    expect(components.length).toBeGreaterThanOrEqual(40));
});
