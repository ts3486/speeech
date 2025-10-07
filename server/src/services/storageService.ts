import { createSignedUploadUrl } from "../lib/storage";

export const storageService = {
  async getSignedUploadUrl({
    sessionId,
    contentType
  }: {
    sessionId: string;
    contentType: string;
  }) {
    return createSignedUploadUrl({ sessionId, contentType });
  }
};
