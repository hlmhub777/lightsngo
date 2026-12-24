import { safeNext } from "@/lib/safeNext";

/** Where the sign-up confirmation email brings people back: logged in, on the page they came for. */
export function confirmRedirectUrl(): string {
  return `${window.location.origin}/auth/callback?confirmed=1&next=${encodeURIComponent(safeNext())}`;
}
