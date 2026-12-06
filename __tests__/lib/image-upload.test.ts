/**
 * @jest-environment node
 */
import {
  MAX_PHOTO_BYTES,
  dataUrlBytes,
  isAllowedPhotoType,
  photoDataUrlError,
} from "@/lib/image-upload";

const small = `data:image/jpeg;base64,${Buffer.from("hello world").toString("base64")}`;

describe("isAllowedPhotoType", () => {
  it("accepts jpeg, png and webp", () => {
    expect(isAllowedPhotoType("image/jpeg")).toBe(true);
    expect(isAllowedPhotoType("image/png")).toBe(true);
    expect(isAllowedPhotoType("IMAGE/WEBP")).toBe(true);
  });

  it("rejects gif, svg and pdf", () => {
    expect(isAllowedPhotoType("image/gif")).toBe(false);
    expect(isAllowedPhotoType("image/svg+xml")).toBe(false);
    expect(isAllowedPhotoType("application/pdf")).toBe(false);
  });
});

describe("dataUrlBytes", () => {
  it("reports the decoded size", () => {
    expect(dataUrlBytes(small)).toBe("hello world".length);
    expect(dataUrlBytes("data:image/png;base64,AAAA")).toBe(3);
    expect(dataUrlBytes("data:image/png;base64,AAA=")).toBe(2);
  });

  it("returns 0 for something that is not a data URL", () => {
    expect(dataUrlBytes("https://example.com/pet.jpg")).toBe(0);
  });
});

describe("photoDataUrlError", () => {
  it("passes a normal small photo", () => {
    expect(photoDataUrlError(small)).toBeNull();
  });

  it("asks for a photo when the field is empty", () => {
    expect(photoDataUrlError("")).toBe("Add a photo of the pet.");
  });

  it("rejects a type we do not store", () => {
    expect(photoDataUrlError("data:image/gif;base64,R0lGOD")).toBe(
      "Use a JPEG, PNG or WebP photo.",
    );
    expect(photoDataUrlError("https://example.com/pet.jpg")).toBe(
      "Use a JPEG, PNG or WebP photo.",
    );
  });

  it("rejects a photo over the size limit", () => {
    const big = `data:image/jpeg;base64,${"A".repeat(Math.ceil((MAX_PHOTO_BYTES + 1024) / 3) * 4)}`;
    expect(photoDataUrlError(big)).toBe("That photo is too large. Use one under 2 MB.");
  });

  it("accepts a photo just under the limit", () => {
    const near = `data:image/jpeg;base64,${"A".repeat(Math.floor(MAX_PHOTO_BYTES / 3) * 4)}`;
    expect(photoDataUrlError(near)).toBeNull();
  });
});
