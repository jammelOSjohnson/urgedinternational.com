import { beforeEach, describe, expect, it } from "vitest";
import {
  clearGeofenceSession,
  readAddressResult,
  readGpsChecked,
  readGpsInside,
  writeAddressResult,
  writeGpsResult,
} from "./geofenceSession";

const STORAGE_KEY = "urged.geofence.session";

describe("geofenceSession", () => {
  beforeEach(() => {
    clearGeofenceSession();
    sessionStorage.clear();
  });

  it("persists gpsChecked through readSession (round-trip)", () => {
    writeGpsResult(true);
    expect(readGpsChecked()).toBe(true);
    expect(readGpsInside()).toBe(true);

    writeGpsResult(false);
    expect(readGpsChecked()).toBe(true);
    expect(readGpsInside()).toBe(false);
  });

  it("stores and reads address fence results", () => {
    writeAddressResult("101 Top Hill Hayes", true);
    expect(readAddressResult("101 Top Hill Hayes")).toBe(true);
    expect(readAddressResult("other")).toBeUndefined();
  });

  it("clearGeofenceSession removes sessionStorage and resets GPS flags", () => {
    writeGpsResult(true);
    writeAddressResult("101 Top Hill", false);
    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull();

    clearGeofenceSession();

    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(readGpsChecked()).toBe(false);
    expect(readGpsInside()).toBe(false);
    expect(readAddressResult("101 Top Hill")).toBeUndefined();
  });
});
