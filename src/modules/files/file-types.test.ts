import { describe, expect, it } from "vitest";
import { cleanFileName, fileTypeFor, formatBytes, opensInBrowser } from "./file-types";

describe("file types", () => {
  it("knows the teaching file types, by extension and in any letter case", () => {
    expect(fileTypeFor("Lecture.PPTX")?.kind).toBe("powerpoint");
    expect(fileTypeFor("worksheet.pdf")?.mime).toBe("application/pdf");
    expect(fileTypeFor("problem set.docx")?.kind).toBe("word");
    expect(fileTypeFor("data.xlsx")?.kind).toBe("excel");
    expect(fileTypeFor("photo.JPEG")?.kind).toBe("image");
    expect(fileTypeFor("demo.mp4")?.kind).toBe("video");
  });

  it("refuses types that could run code in a browser or on a computer", () => {
    for (const name of ["page.html", "logo.svg", "setup.exe", "script.js", "noextension", "archive.zip"]) {
      expect(fileTypeFor(name)).toBeNull();
    }
  });

  it("shows only safe kinds inside the page", () => {
    expect(opensInBrowser("pdf")).toBe(true);
    expect(opensInBrowser("video")).toBe(true);
    expect(opensInBrowser("word")).toBe(false);
  });

  it("strips folders and control characters from names", () => {
    expect(cleanFileName("../../etc/passwd.pdf")).toBe("passwd.pdf");
    expect(cleanFileName("C:\\Users\\me\\Lab 4.pdf")).toBe("Lab 4.pdf");
    expect(cleanFileName("bad\u0000name.pdf")).toBe("badname.pdf");
    expect(cleanFileName("   ")).toBe("file");
  });

  it("formats sizes for people", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(146 * 1024 * 1024)).toBe("146 MB");
  });
});
