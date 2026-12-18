export type ProfileAddressFields = {
  addressLine1?: string;
  addressLine2?: string;
  contactNumber?: string;
  fullName?: string;
};

export function hasNonEmpty(value?: string): boolean {
  return !!(value ?? "").trim();
}

/** Missing delivery address line 1, contact number, or full name. */
export function isProfileIncomplete(
  userInfo?: ProfileAddressFields | null,
): boolean {
  return (
    !hasNonEmpty(userInfo?.addressLine1) ||
    !hasNonEmpty(userInfo?.contactNumber) ||
    !hasNonEmpty(userInfo?.fullName)
  );
}

/** Location modal may be dismissed only when required profile fields are present. */
export function canDismissLocationModal(
  userInfo?: ProfileAddressFields | null,
): boolean {
  return !isProfileIncomplete(userInfo);
}

/**
 * Geocode / cache key for delivery address.
 * Requires addressLine1 — AddressLine2 alone must not count as a complete address.
 */
export function buildDeliveryAddressKey(
  userInfo?: ProfileAddressFields | null,
): string {
  const line1 = (userInfo?.addressLine1 ?? "").trim();
  if (!line1) return "";
  const line2 = (userInfo?.addressLine2 ?? "").trim();
  return [line1, line2].filter(Boolean).join(" ");
}
