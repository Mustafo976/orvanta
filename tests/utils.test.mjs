import { test } from "node:test";
import assert from "node:assert/strict";

// Test pure logic mirrored from API validation
function validDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(s + "T00:00:00Z").getTime());
}
function validCoord(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -60 && lat <= 80 && lon >= -180 && lon <= 180;
}

test("date validation", () => {
  assert.equal(validDate("2024-01-01"), true);
  assert.equal(validDate("2024-13-01"), false);
  assert.equal(validDate("2024/01/01"), false);
});

test("coordinate validation", () => {
  assert.equal(validCoord(41.2995, 69.2401), true);
  assert.equal(validCoord(95, 0), false);
  assert.equal(validCoord(0, 200), false);
});

test("NDVI scale factor", () => {
  const raw = 3939;
  assert.ok(Math.abs(raw * 0.0001 - 0.3939) < 1e-9);
});
