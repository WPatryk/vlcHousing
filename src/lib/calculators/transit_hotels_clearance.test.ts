import { describe, expect, it } from "vitest";
import { checkGarageClearance } from "./transit_hotels";

describe("measured garage clearance", () => {
  it("requires the full 5 cm margin", () => {
    expect(
      checkGarageClearance({
        garageHeightLimitM: 2.04,
        vehicleHeightWithBoxM: 2,
      }),
    ).toBe("too_low");
    expect(
      checkGarageClearance({
        garageHeightLimitM: 2.05,
        vehicleHeightWithBoxM: 2,
      }),
    ).toBe("fits");
  });
  it("does not certify an unknown vehicle or garage height", () => {
    expect(
      checkGarageClearance({
        garageHeightLimitM: 2.5,
        vehicleHeightWithBoxM: null,
      }),
    ).toBe("unknown_vehicle");
    expect(
      checkGarageClearance({
        garageHeightLimitM: null,
        vehicleHeightWithBoxM: 2,
      }),
    ).toBe("unknown_garage");
  });
});
