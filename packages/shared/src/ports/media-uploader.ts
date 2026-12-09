export type MediaUploadPurpose =
  | "listing_gallery"
  | "rental_inspection_before"
  | "rental_inspection_after"
  | "service_order_photo"
  | "kyc_document";

export interface PresignedUploadTicket {
  uploadUrl: string;
  publicFileUrl: string;
  fileKey: string;
  expiresAtUtc: string;
  requiredHeaders: Record<string, string>;
}

export interface CompressedMediaAsset {
  uri: string;
  mimeType: "image/jpeg" | "image/webp";
  sizeBytes: number;
  width: number;
  height: number;
}

/**
 * Outbound Port прямой загрузки медиа в S3 по Presigned URL
 * (минуя прогон тяжелых фото со стройплощадки через основной API-сервер).
 */
export interface IMediaUploader {
  compressBeforeUpload(localUri: string, maxWidthPx?: number): Promise<CompressedMediaAsset>;
  requestPresignedTicket(
    purpose: MediaUploadPurpose,
    mimeType: CompressedMediaAsset["mimeType"],
    sizeBytes: number
  ): Promise<PresignedUploadTicket>;
  uploadDirectToS3(
    ticket: PresignedUploadTicket,
    asset: CompressedMediaAsset,
    onProgress?: (percent: number) => void
  ): Promise<string>;
}
