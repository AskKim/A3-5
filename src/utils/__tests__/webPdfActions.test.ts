// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Printed pedigrees depend on this adapter: it must hand the PDF builder real JPEG bytes (not a
 * WebP or PNG that the PDF cannot embed), must shrink an oversized photo, and must refuse anything
 * that is not a safe raster data URL instead of trying to decode it. The download path is pinned
 * too, because a wrong filename or MIME type is invisible until the file will not open.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadBinaryFile } from "../webFileActions";
import {
  buildAndDownloadPdfDocument,
  rasterDataUrlToPdfJpeg,
} from "../webPdfActions";

vi.mock("../webFileActions", () => ({
  downloadBinaryFile: vi.fn(async () => undefined),
}));

const JPEG_DATA_URL = "data:image/jpeg;base64,/9j/2Q==";
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

class ControlledImage {
  decoding = "";
  naturalWidth = 0;
  naturalHeight = 0;
  width = 0;
  height = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private source = "";
  fail = false;

  get src(): string {
    return this.source;
  }

  set src(value: string) {
    this.source = value;
    if (!value) return;
    queueMicrotask(() => (this.fail ? this.onerror?.() : this.onload?.()));
  }
}

interface FakeCanvas {
  width: number;
  height: number;
  getContext: () => Record<string, unknown> | null;
  toDataURL: () => string;
}

function installCanvas(
  getContext: () => Record<string, unknown> | null,
): FakeCanvas {
  const canvas: FakeCanvas = {
    width: 0,
    height: 0,
    getContext,
    toDataURL: () => JPEG_DATA_URL,
  };
  vi.spyOn(document, "createElement").mockImplementation(((tagName: string) => {
    if (tagName === "canvas") return canvas as unknown as HTMLElement;
    return document.createElementNS("http://www.w3.org/1999/xhtml", tagName);
  }) as typeof document.createElement);
  return canvas;
}

function installImage(width: number, height: number, fail = false): void {
  vi.stubGlobal(
    "Image",
    class extends ControlledImage {
      constructor() {
        super();
        this.naturalWidth = width;
        this.naturalHeight = height;
        this.fail = fail;
      }
    },
  );
}

const drawingContext = () => ({
  fillStyle: "",
  imageSmoothingEnabled: false,
  imageSmoothingQuality: "low",
  fillRect: vi.fn(),
  drawImage: vi.fn(),
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(downloadBinaryFile).mockClear();
});

describe("rasterDataUrlToPdfJpeg", () => {
  it("refuses anything that is not a safe raster data URL", async () => {
    await expect(rasterDataUrlToPdfJpeg(undefined)).resolves.toBeUndefined();
    await expect(
      rasterDataUrlToPdfJpeg("javascript:alert(1)"),
    ).resolves.toBeUndefined();
    await expect(
      rasterDataUrlToPdfJpeg("https://example.com/photo.png"),
    ).resolves.toBeUndefined();
  });

  it("shrinks an oversized photo and returns baseline JPEG bytes", async () => {
    installCanvas(drawingContext);
    installImage(840, 420);

    const result = await rasterDataUrlToPdfJpeg(PNG_DATA_URL, 420);

    expect(result).toBeDefined();
    expect([result?.width, result?.height]).toEqual([420, 210]);
    expect(result?.bytes[0]).toBe(0xff);
    expect(result?.bytes[1]).toBe(0xd8);
  });

  it("gives up when the image has no dimensions, fails to load, or has no 2d context", async () => {
    installCanvas(drawingContext);
    installImage(0, 0);
    await expect(rasterDataUrlToPdfJpeg(PNG_DATA_URL)).resolves.toBeUndefined();

    installCanvas(drawingContext);
    installImage(100, 100, true);
    await expect(rasterDataUrlToPdfJpeg(PNG_DATA_URL)).resolves.toBeUndefined();

    installCanvas(() => null);
    installImage(100, 100);
    await expect(rasterDataUrlToPdfJpeg(PNG_DATA_URL)).resolves.toBeUndefined();
  });
});

describe("buildAndDownloadPdfDocument", () => {
  it("downloads the built bytes as application/pdf", async () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

    await buildAndDownloadPdfDocument("pedigree.pdf", { id: "a" }, () => bytes);

    expect(downloadBinaryFile).toHaveBeenCalledWith(
      "pedigree.pdf",
      bytes,
      "application/pdf",
    );
  });

  it("names a PDF for an HTML target instead of downloading markup", async () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);

    await buildAndDownloadPdfDocument(
      "herd-report.html",
      { id: "a" },
      () => bytes,
    );
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      "herd-report.pdf",
      bytes,
      "application/pdf",
    );

    await buildAndDownloadPdfDocument("herd-report", { id: "a" }, () => bytes);
    expect(downloadBinaryFile).toHaveBeenLastCalledWith(
      "herd-report.pdf",
      bytes,
      "application/pdf",
    );
  });
});
