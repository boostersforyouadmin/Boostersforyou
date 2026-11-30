/**
 * Paste the Crisp website ID here, or set NEXT_PUBLIC_CRISP_WEBSITE_ID.
 * Leave both empty and the chat stays off.
 */
export const CRISP_WEBSITE_ID_PLACEHOLDER = "276ead00-0e14-46a9-b78d-0acd8caab20b";

export function crispWebsiteId() {
  const fromEnv = process.env.NEXT_PUBLIC_CRISP_WEBSITE_ID?.trim() ?? "";
  return fromEnv || CRISP_WEBSITE_ID_PLACEHOLDER.trim();
}

export type CrispSection = "boosting" | "accounts" | "currency" | "coaching";

export function crispSection(pathname: string, tab: string | null): CrispSection | null {
  if (pathname.startsWith("/accounts") || (pathname === "/" && tab === "accounts")) return "accounts";
  if (pathname.startsWith("/currency")) return "currency";
  if (pathname.startsWith("/coaching")) return "coaching";
  if (pathname === "/" || pathname.startsWith("/games")) return "boosting";
  return null;
}
