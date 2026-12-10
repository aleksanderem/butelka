import { describe, expect, it } from "vitest";

import { roomContentPaddingTop } from "@/game/room-content-padding";

const TOP_INSET = 24;

describe("roomContentPaddingTop", () => {
  it("lista pod paskiem stanu: odejmuje inset, bo nagłówek wchodzi pod pasek", () => {
    expect(
      roomContentPaddingTop({ headerHeight: 160, topInset: TOP_INSET, underStatusBar: false })
    ).toBe(146);
  });

  it("lista od samej góry: liczy cały nagłówek", () => {
    expect(
      roomContentPaddingTop({ headerHeight: 160, topInset: TOP_INSET, underStatusBar: true })
    ).toBe(170);
  });

  it.each([0, 10, TOP_INSET, 160, 300])(
    "nagłówek %i: treść zaczyna się w tym samym miejscu ekranu w obu układach",
    (headerHeight) => {
      const below = roomContentPaddingTop({
        headerHeight,
        topInset: TOP_INSET,
        underStatusBar: false,
      });
      const under = roomContentPaddingTop({
        headerHeight,
        topInset: TOP_INSET,
        underStatusBar: true,
      });
      expect(under).toBe(TOP_INSET + below);
    }
  );
});
