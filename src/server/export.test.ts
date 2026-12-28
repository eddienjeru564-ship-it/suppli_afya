import { describe, expect, it } from "vitest";
import { csvCell } from "./export";

describe("csvCell", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell("Achieng, Sarah")).toBe('"Achieng, Sarah"');
    expect(csvCell('Say "hi"')).toBe('"Say ""hi"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
  });
  it("never lets a spreadsheet run a cell as a formula", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+254700")).toBe("'+254700");
    expect(csvCell("@x")).toBe("'@x");
  });
  it("leaves plain values alone", () => {
    expect(csvCell("Wanjiru")).toBe("Wanjiru");
    expect(csvCell(3900)).toBe("3900");
    expect(csvCell(null)).toBe("");
  });
});
