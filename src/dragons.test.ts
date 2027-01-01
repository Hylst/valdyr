import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  buildBodyGeometry,
  buildClawGeometry,
  buildHornGeometry,
  buildJawGeometry,
  buildSkullGeometry,
  buildToothGeometry,
  buildWingMembraneShape,
} from "./components/DragonGeometry";
import { dragonVariants } from "./components/DragonTextures";

function expectValidGeometry(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute("position");
  expect(position.count).toBeGreaterThan(0);
  for (let index = 0; index < position.count; index++) {
    expect(Number.isFinite(position.getX(index))).toBe(true);
    expect(Number.isFinite(position.getY(index))).toBe(true);
    expect(Number.isFinite(position.getZ(index))).toBe(true);
  }
}

describe("dragonVariants", () => {
  it("propose cinq morphologies distinctes et nommees", () => {
    expect(dragonVariants).toHaveLength(5);
    expect(new Set(dragonVariants.map((variant) => variant.id)).size).toBe(5);
    expect(new Set(dragonVariants.map((variant) => variant.label)).size).toBe(5);
    for (const variant of dragonVariants) {
      expect(variant.label.length).toBeGreaterThan(2);
      expect(variant.desc.length).toBeGreaterThan(2);
    }
  });
});

describe("geometries du dragon", () => {
  it("construit un corps, un crane et une machoire valides", () => {
    expectValidGeometry(buildBodyGeometry());
    expectValidGeometry(buildSkullGeometry());
    expectValidGeometry(buildJawGeometry());
  });

  it("construit des cornes, dents et griffes valides", () => {
    expectValidGeometry(buildHornGeometry(1.4, 0.16, 0.3));
    expectValidGeometry(buildToothGeometry(0.14, 0.03));
    expectValidGeometry(buildClawGeometry(0.3, 0.06));
  });

  it("construit une membrane d'aile fermee", () => {
    const shape = buildWingMembraneShape();
    const points = shape.getPoints(24);
    expect(points.length).toBeGreaterThan(4);
    for (const point of points) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
  });
});
