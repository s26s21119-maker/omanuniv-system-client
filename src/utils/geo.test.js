// Tests for the location helpers: distance, readable distance and reading the browser position.
import { describe, it, expect, vi, afterEach } from "vitest";
import { distanceMeters, formatMeters, getCurrentPosition } from "./geo";

afterEach(() => { vi.unstubAllGlobals(); });

describe("location helpers", () => {
  it("calculates zero distance for the same point", () => {
    expect(distanceMeters(23.588, 58.3829, 23.588, 58.3829)).toBe(0);
  });
  it("calculates about 1.1 km for 0.01 degrees of latitude", () => {
    const d = distanceMeters(23.588, 58.3829, 23.598, 58.3829);
    expect(d).toBeGreaterThan(1100);
    expect(d).toBeLessThan(1125);
  });
  it("formats meters and kilometers", () => {
    expect(formatMeters(450.4)).toBe("450 m");
    expect(formatMeters(3240)).toBe("3.2 km");
  });
  it("reads the browser position", async () => {
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: ok => ok({ coords: { latitude: 23.5, longitude: 58.4, accuracy: 12 } }) } });
    await expect(getCurrentPosition()).resolves.toEqual({ latitude: 23.5, longitude: 58.4, accuracy: 12 });
  });
  it("explains a denied permission", async () => {
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: (_ok, fail) => fail({ code: 1 }) } });
    await expect(getCurrentPosition()).rejects.toThrow("permission was denied");
  });
});
