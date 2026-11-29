import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary using the environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ALLOWED_IMAGE_DATA_URI = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i;
const ALLOWED_VIDEO_DATA_URI = /^data:video\/(mp4|webm|quicktime);base64,/i;
const ALLOWED_DOC_DATA_URI = /^data:(application\/pdf|image\/(jpeg|jpg|png|webp));base64,/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

function getBase64ByteLength(dataUri: string): number {
  const commaIdx = dataUri.indexOf(',');
  if (commaIdx === -1) return Infinity;
  return Buffer.from(dataUri.slice(commaIdx + 1), 'base64').byteLength;
}

function isSafeRemoteUrl(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed);
}

/**
 * Validates and uploads a single image/video to Cloudinary if it is a safe base64 string.
 * Rejects disallowed MIME types (e.g. SVG, HTML, JS) and oversized payloads.
 */
export async function uploadImage(imageStr: string | null | undefined): Promise<string | null> {
  if (!imageStr) return null;
  const trimmed = String(imageStr).trim();

  if (trimmed.startsWith('data:')) {
    const isImage = ALLOWED_IMAGE_DATA_URI.test(trimmed);
    const isVideo = ALLOWED_VIDEO_DATA_URI.test(trimmed);
    if (!isImage && !isVideo) {
      throw new Error('Unsupported media format. Only JPG, PNG, WebP, GIF, MP4, or WebM are allowed.');
    }

    const byteSize = getBase64ByteLength(trimmed);
    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (byteSize > maxBytes) {
      throw new Error(`Uploaded file exceeds maximum allowed size (${isVideo ? '15MB' : '5MB'}).`);
    }

    try {
      const response = await cloudinary.uploader.upload(trimmed, {
        folder: 'majh-boisar',
        resource_type: isVideo ? 'video' : 'image',
      });
      return response.secure_url;
    } catch (error) {
      console.error('Error uploading media to Cloudinary:', error);
      // Fallback only for validated, size-checked images so oversized/malicious blobs are never stored
      return isImage && byteSize <= 1024 * 1024 ? trimmed : null;
    }
  }

  return isSafeRemoteUrl(trimmed) ? trimmed : null;
}

/**
 * Uploads multiple validated images or media items to Cloudinary.
 */
export async function uploadGallery(gallery: string[] | null | undefined): Promise<string[]> {
  if (!gallery || !Array.isArray(gallery)) return [];

  const uploadPromises = gallery.slice(0, 20).map((img) => uploadImage(img).catch(() => null));
  const results = await Promise.all(uploadPromises);

  return results.filter((url): url is string => url !== null);
}

/**
 * Validates and uploads a resume/document (PDF, JPG, PNG, WebP) to Cloudinary.
 */
export async function uploadFile(fileStr: string | null | undefined): Promise<string | null> {
  if (!fileStr) return null;
  const trimmed = String(fileStr).trim();

  if (trimmed.startsWith('data:')) {
    if (!ALLOWED_DOC_DATA_URI.test(trimmed)) {
      throw new Error('Unsupported document type. Only PDF, JPG, PNG, or WebP files are allowed.');
    }
    const byteSize = getBase64ByteLength(trimmed);
    if (byteSize > MAX_DOC_BYTES) {
      throw new Error('Document exceeds maximum 5MB size limit.');
    }

    try {
      const response = await cloudinary.uploader.upload(trimmed, {
        folder: 'majh-boisar-resumes',
        resource_type: 'auto',
      });
      return response.secure_url;
    } catch (error) {
      console.error('Error uploading file to Cloudinary:', error);
      return null;
    }
  }

  return isSafeRemoteUrl(trimmed) ? trimmed : null;
}
