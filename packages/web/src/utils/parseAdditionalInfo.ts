export type ParsedAdditionalInfo = {
  contactnum: string;
  email: string;
  fullname: string;
};

/**
 * Parses order AdditionalInfo strings of the form:
 *   ContactNum + " " + email + " " + fullName
 * Handles spaced phone numbers and single- or multi-word names by
 * anchoring on the email token.
 */
export function parseAdditionalInfo(
  raw: string | null | undefined,
): ParsedAdditionalInfo {
  const empty: ParsedAdditionalInfo = {
    contactnum: "",
    email: "",
    fullname: "",
  };

  if (raw == null) return empty;
  const trimmed = String(raw).trim();
  if (trimmed === "") return empty;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const emailIndex = tokens.findIndex((t) => t.includes("@"));

  if (emailIndex >= 0) {
    return {
      contactnum: tokens.slice(0, emailIndex).join(" ").trim(),
      email: tokens[emailIndex],
      fullname: tokens.slice(emailIndex + 1).join(" ").trim(),
    };
  }

  // No email token: best-effort — leading digit-ish tokens as phone, rest as name
  let phoneEnd = 0;
  while (
    phoneEnd < tokens.length &&
    /^[\d+()\-./]+$/.test(tokens[phoneEnd])
  ) {
    phoneEnd += 1;
  }

  if (phoneEnd > 0) {
    return {
      contactnum: tokens.slice(0, phoneEnd).join(" ").trim(),
      email: "",
      fullname: tokens.slice(phoneEnd).join(" ").trim(),
    };
  }

  return {
    contactnum: "",
    email: "",
    fullname: trimmed,
  };
}
