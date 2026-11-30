import fs from 'fs';
import path from 'path';
import {
  findStoredFilePathSync,
  isPathInside,
  parseStoredFileUrl,
} from '@/lib/storage';

export interface ImageMetadata {
  width: number;
  height: number;
  isPortrait: boolean;
  aspectRatio: number;
}

/**
 * Fast zero-dependency server-side reader for JPEG & PNG image dimensions.
 * Resolves managed uploads from private storage (`storage/`) and static assets
 * safely within `public/`.
 */
export function getImageMetadata(relativeOrAbsUrl: string | null | undefined): ImageMetadata | null {
  if (!relativeOrAbsUrl) return null;

  try {
    let fullPath: string | null = null;
    const parsedStored = parseStoredFileUrl(relativeOrAbsUrl);

    if (parsedStored) {
      fullPath = findStoredFilePathSync(
        parsedStored.category,
        parsedStored.filename
      );
    } else {
      const cleanPath = relativeOrAbsUrl.split(/[?#]/)[0].replace(/^\/+/, '');
      const publicDir = path.resolve(process.cwd(), 'public');
      const candidate = path.resolve(publicDir, cleanPath);
      if (isPathInside(publicDir, candidate)) {
        fullPath = candidate;
      }
    }

    if (!fullPath || !fs.existsSync(/*turbopackIgnore: true*/ fullPath)) return null;

    const buffer = fs.readFileSync(/*turbopackIgnore: true*/ fullPath);

    // PNG dimension detection (first 24 bytes)
    if (
      buffer.length >= 24 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      if (width > 0 && height > 0) {
        return {
          width,
          height,
          isPortrait: height > width * 1.05,
          aspectRatio: width / height,
        };
      }
    }

    // JPEG dimension detection
    if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset < buffer.length - 8) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];

        // SOF0, SOF1, SOF2 markers
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          if (width > 0 && height > 0) {
            return {
              width,
              height,
              isPortrait: height > width * 1.05,
              aspectRatio: width / height,
            };
          }
        }
        const length = buffer.readUInt16BE(offset + 2);
        offset += 2 + length;
      }
    }
  } catch {
    // Graceful fallback if file cannot be read
    return null;
  }

  return null;
}

