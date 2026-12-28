import { describe, expect, it } from "vitest";
import { extensionFor, isCardSide, sniffCardType } from "./cards";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
const ascii = (s: string) => new Uint8Array([...s].map((c) => c.charCodeAt(0)));

describe("card files", () => {
  it("knows real images and PDFs by their first bytes", () => {
    expect(sniffCardType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a))).toBe("image/png");
    expect(sniffCardType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffCardType(ascii("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffCardType(ascii("%PDF-1.7\n"))).toBe("application/pdf");
  });

  it("refuses anything else, whatever it's called", () => {
    expect(sniffCardType(ascii("<html><script>alert(1)</script>"))).toBeNull();
    expect(sniffCardType(ascii("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(sniffCardType(new Uint8Array())).toBeNull();
  });

  it("only has a front and a back", () => {
    expect(isCardSide("front")).toBe(true);
    expect(isCardSide("back")).toBe(true);
    expect(isCardSide("../etc")).toBe(false);
    expect(extensionFor("image/jpeg")).toBe("jpg");
  });
});
