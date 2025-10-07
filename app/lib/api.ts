import {
  SessionCreatePayload,
  type Category,
  type Rubric,
  type SessionDetail,
  type SessionSummary,
  type RealtimeToken,
  type SessionCreateResponse
} from "./types";

async function request<T>(input: RequestInfo, init?: RequestInit) {
  const response = await fetch(input, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Request failed: ${response.status} ${errorText}`);
  }

  if (response.status === 204) {
    return null as T;
  }

  const contentType = response.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    return response.json() as Promise<T>;
  }
  return (response.text() as unknown) as T;
}

export const api = {
  async getCategories(): Promise<Category[]> {
    const data = await request<{ categories: Category[] }>("/api/metadata/categories");
    return data.categories;
  },

  async getRubrics(): Promise<Rubric[]> {
    const data = await request<{ rubrics: Rubric[] }>("/api/metadata/rubrics");
    return data.rubrics;
  },

  async createSession(payload: SessionCreatePayload): Promise<SessionCreateResponse> {
    return request<SessionCreateResponse>("/api/session", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  async listSessions(userId?: string): Promise<SessionSummary[]> {
    const params = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    const data = await request<{ sessions: SessionSummary[] }>(`/api/sessions${params}`);
    return data.sessions;
  },

  async getSessionDetail(id: string): Promise<SessionDetail> {
    return request<SessionDetail>(`/api/sessions/${id}`);
  },

  async getRealtimeToken(): Promise<RealtimeToken> {
    return request<RealtimeToken>("/api/realtime/token", { method: "POST" });
  },

  async submitOffer(offerSdp: string, model?: string): Promise<string> {
    return request<string>("/api/realtime/offer", {
      method: "POST",
      body: JSON.stringify({ sdp: offerSdp, model })
    });
  },

  async requestUploadUrl(sessionId: string, contentType: string) {
    return request<{ uploadUrl: string; publicUrl: string; key: string; expiresAt: string }>(
      "/api/upload-url",
      {
        method: "POST",
        body: JSON.stringify({ sessionId, contentType })
      }
    );
  },

  async submitAzureAnalytics(sessionId: string, blobUrl: string) {
    return request("/api/analytics/azure", {
      method: "POST",
      body: JSON.stringify({ sessionId, blobUrl })
    });
  },

  async triggerScore(sessionId: string) {
    return request("/api/score", {
      method: "POST",
      body: JSON.stringify({ sessionId })
    });
  },

  async rescore(sessionId: string, rubricVersion?: string) {
    return request("/api/rescore", {
      method: "POST",
      body: JSON.stringify({ sessionId, rubricVersion })
    });
  }
};
