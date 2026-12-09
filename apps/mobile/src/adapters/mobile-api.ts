import {
  HttpApiClient,
  HttpBookingRepository,
  HttpCatalogRepository,
  parseMobileEnv,
  type IBookingRepository,
  type ICatalogRepository,
} from "@ustorent/shared";
import { ExpoSecureTokenStorage } from "./secure-token-storage";
import { ExpoS3PresignedUploader } from "./s3-media-uploader";

export const mobileEnv = parseMobileEnv({
  EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
  EXPO_PUBLIC_DEFAULT_CURRENCY: process.env.EXPO_PUBLIC_DEFAULT_CURRENCY,
  EXPO_PUBLIC_DEFAULT_TIMEZONE: process.env.EXPO_PUBLIC_DEFAULT_TIMEZONE,
});

export const mobileTokenStorage = new ExpoSecureTokenStorage();

export const mobileHttpClient = new HttpApiClient({
  baseUrl: mobileEnv.EXPO_PUBLIC_API_BASE_URL,
  platform: "mobile",
  tokenStorage: mobileTokenStorage,
});

export const mobileCatalogRepository: ICatalogRepository = new HttpCatalogRepository(
  mobileHttpClient
);

export const mobileBookingRepository: IBookingRepository = new HttpBookingRepository(
  mobileHttpClient
);

export const mobileMediaUploader = new ExpoS3PresignedUploader(mobileHttpClient);
