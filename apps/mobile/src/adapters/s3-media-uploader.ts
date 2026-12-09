import { z } from "zod";
import * as ImageManipulator from "expo-image-manipulator";
import {
  UtcIsoDateTimeSchema,
  type CompressedMediaAsset,
  type HttpApiClient,
  type IMediaUploader,
  type MediaUploadPurpose,
  type PresignedUploadTicket,
} from "@ustorent/shared";

const PresignedUploadTicketSchema = z.object({
  uploadUrl: z.string().url(),
  publicFileUrl: z.string().url(),
  fileKey: z.string().min(1),
  expiresAtUtc: UtcIsoDateTimeSchema,
  requiredHeaders: z.record(z.string(), z.string()),
});

/**
 * Мобильный адаптер загрузки фотофиксации состояния до/после аренды и KYC:
 * 1. Сжимает тяжелые фото с камеры телефона (до 1600px, JPEG 0.78) для экономии трафика на стройке.
 * 2. Запрашивает одноразовый Presigned URL у API.
 * 3. Загружает бинарный файл напрямую в S3, не нагружая основной API-шлюз.
 */
export class ExpoS3PresignedUploader implements IMediaUploader {
  constructor(private readonly apiClient: HttpApiClient) {}

  public async compressBeforeUpload(
    localUri: string,
    maxWidthPx: number = 1600
  ): Promise<CompressedMediaAsset> {
    const manipulated = await ImageManipulator.manipulateAsync(
      localUri,
      [{ resize: { width: maxWidthPx } }],
      { compress: 0.78, format: ImageManipulator.SaveFormat.JPEG }
    );

    const fileResponse = await fetch(manipulated.uri);
    const blob = await fileResponse.blob();

    return {
      uri: manipulated.uri,
      mimeType: "image/jpeg",
      sizeBytes: blob.size,
      width: manipulated.width,
      height: manipulated.height,
    };
  }

  public async requestPresignedTicket(
    purpose: MediaUploadPurpose,
    mimeType: CompressedMediaAsset["mimeType"],
    sizeBytes: number
  ): Promise<PresignedUploadTicket> {
    return this.apiClient.request({
      method: "POST",
      path: "/media/presigned-uploads",
      body: { purpose, mimeType, sizeBytes },
      responseSchema: PresignedUploadTicketSchema,
    });
  }

  public async uploadDirectToS3(
    ticket: PresignedUploadTicket,
    asset: CompressedMediaAsset
  ): Promise<string> {
    const localResponse = await fetch(asset.uri);
    const binaryBlob = await localResponse.blob();

    const s3Response = await fetch(ticket.uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": asset.mimeType,
        ...ticket.requiredHeaders,
      },
      body: binaryBlob,
    });

    if (!s3Response.ok) {
      throw new Error(`Ошибка прямой загрузки фото в облако S3 (${s3Response.status})`);
    }

    return ticket.publicFileUrl;
  }
}
