import { createEphemeralKey, forwardRealtimeOffer } from "../lib/openai";

export const realtimeService = {
  async handleOffer({ sdp, model }: { sdp: string; model?: string }) {
    return forwardRealtimeOffer({ sdp, model });
  },

  async issueEphemeralToken() {
    const token = await createEphemeralKey();
    const turnUrls = process.env.TURN_URLS?.split(",").filter(Boolean) ?? [];
    const iceServers = turnUrls.map((url) => ({
      urls: url.trim(),
      username: process.env.TURN_USERNAME,
      credential: process.env.TURN_CREDENTIAL
    }));

    return {
      ...token,
      iceServers
    };
  }
};
