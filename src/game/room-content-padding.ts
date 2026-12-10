/** Margines między nagłówkiem pokoju a treścią. */
const GAP_BELOW_HEADER = 10;

/**
 * Górny odstęp treści pokoju. Nagłówek sięga pod pasek stanu, więc jego wysokość zawiera inset.
 * `underStatusBar`: lista zaczyna się od samej góry ekranu (Android z rozmyciem), a nie pod paskiem
 * stanu — wtedy odstęp jest większy o inset i treść wypada w tym samym miejscu ekranu.
 */
export function roomContentPaddingTop({
  headerHeight,
  topInset,
  underStatusBar,
}: {
  headerHeight: number;
  topInset: number;
  underStatusBar: boolean;
}): number {
  const belowStatusBar = Math.max(0, headerHeight - topInset) + GAP_BELOW_HEADER;
  return underStatusBar ? topInset + belowStatusBar : belowStatusBar;
}
