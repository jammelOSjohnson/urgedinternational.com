import { describe, expect, it } from "vitest";
import {
  buildDeliveryAddressKey,
  canDismissLocationModal,
  hasNonEmpty,
  isProfileIncomplete,
} from "./profileCompleteness";

describe("hasNonEmpty", () => {
  it("rejects empty, whitespace, and undefined", () => {
    expect(hasNonEmpty(undefined)).toBe(false);
    expect(hasNonEmpty("")).toBe(false);
    expect(hasNonEmpty("   ")).toBe(false);
  });

  it("accepts trimmed non-empty values", () => {
    expect(hasNonEmpty("Jane")).toBe(true);
    expect(hasNonEmpty("  Jane Doe  ")).toBe(true);
  });
});

describe("isProfileIncomplete", () => {
  const complete = {
    addressLine1: "101 Top Hill",
    contactNumber: "8761231234",
    fullName: "Jane Doe",
  };

  it("is complete when address, phone, and name are set", () => {
    expect(isProfileIncomplete(complete)).toBe(false);
  });

  it("is incomplete when addressLine1 is blank", () => {
    expect(
      isProfileIncomplete({ ...complete, addressLine1: "" }),
    ).toBe(true);
  });

  it("is incomplete when contactNumber is blank", () => {
    expect(
      isProfileIncomplete({ ...complete, contactNumber: "  " }),
    ).toBe(true);
  });

  it("is incomplete when fullName is blank", () => {
    expect(isProfileIncomplete({ ...complete, fullName: "" })).toBe(true);
  });

  it("is incomplete for null/undefined userInfo", () => {
    expect(isProfileIncomplete(null)).toBe(true);
    expect(isProfileIncomplete(undefined)).toBe(true);
  });
});

describe("canDismissLocationModal", () => {
  const complete = {
    addressLine1: "101 Top Hill",
    contactNumber: "8761231234",
    fullName: "Jane Doe",
  };

  it("allows dismiss when profile is complete", () => {
    expect(canDismissLocationModal(complete)).toBe(true);
  });

  it("blocks dismiss when any required field is missing", () => {
    expect(canDismissLocationModal({ ...complete, fullName: "" })).toBe(false);
    expect(canDismissLocationModal({ ...complete, addressLine1: "" })).toBe(
      false,
    );
    expect(canDismissLocationModal({ ...complete, contactNumber: "" })).toBe(
      false,
    );
    expect(canDismissLocationModal(null)).toBe(false);
  });
});

describe("buildDeliveryAddressKey", () => {
  it("returns empty when addressLine1 is missing even if line2 is set", () => {
    expect(
      buildDeliveryAddressKey({
        addressLine1: "",
        addressLine2: "Maypen, Clarendon",
      }),
    ).toBe("");
  });

  it("uses addressLine1 alone when line2 is empty", () => {
    expect(
      buildDeliveryAddressKey({
        addressLine1: "101 Top Hill",
        addressLine2: "",
      }),
    ).toBe("101 Top Hill");
  });

  it("joins line1 and line2 when both present", () => {
    expect(
      buildDeliveryAddressKey({
        addressLine1: "101 Top Hill",
        addressLine2: "Hayes",
      }),
    ).toBe("101 Top Hill Hayes");
  });
});
