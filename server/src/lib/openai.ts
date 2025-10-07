type OfferPayload = {
  sdp: string;
  model?: string;
};

export async function forwardRealtimeOffer({ sdp, model }: OfferPayload): Promise<string> {
  if (process.env.USE_MOCK_LLM === "true") {
    return [
      "v=0",
      "o=- 0 0 IN IP4 127.0.0.1",
      "s=MockRealtime",
      "t=0 0",
      "a=group:BUNDLE audio",
      "m=audio 9 UDP/TLS/RTP/SAVPF 111",
      "c=IN IP4 0.0.0.0",
      "a=mid:audio",
      "a=recvonly",
      "a=rtpmap:111 opus/48000/2"
    ].join("\r\n");
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch("https://api.openai.com/v1/realtime/offer", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/sdp",
      "OpenAI-Beta": "realtime=v1",
      "X-OpenAI-Model": model ?? process.env.OPENAI_REALTIME_MODEL ?? "gpt-4o-realtime-preview"
    },
    body: sdp
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenAI Realtime offer failed: ${response.status} ${text}`);
  }

  return await response.text();
}

export async function createEphemeralKey(): Promise<{ token: string; expiresAt: string }> {
  if (process.env.USE_MOCK_LLM === "true") {
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    return { token: "mock-ephemeral-token", expiresAt };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "OpenAI-Beta": "realtime=v1"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_REALTIME_MODEL ?? "gpt-4o-realtime-preview",
      voice: "alloy"
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to create ephemeral session: ${response.status} ${text}`);
  }

  const json = (await response.json()) as { client_secret: { value: string; expires_at: number } };
  return {
    token: json.client_secret.value,
    expiresAt: new Date(json.client_secret.expires_at * 1000).toISOString()
  };
}

export type ScoringPrompt = {
  system: string;
  user: string;
};

export type ScoringResponse = {
  subscores: Record<
    string,
    {
      score: number;
      why: string;
    }
  >;
  finalScore: number;
  suggestions: string[];
};

export async function invokeScoringModel(prompt: ScoringPrompt): Promise<ScoringResponse> {
  if (process.env.USE_MOCK_LLM === "true") {
    return {
      subscores: {
        thesis_clarity: { score: 80, why: "Thesis stated with room for sharper focus." },
        evidence_structure: { score: 75, why: "Examples present but could be richer." },
        signposting: { score: 70, why: "Transitions existed yet occasional gaps." },
        counterpoints: { score: 65, why: "Alternate views barely acknowledged." },
        summary_cta: { score: 78, why: "Wrap-up concise but CTA soft." }
      },
      finalScore: 74,
      suggestions: [
        "Sharpen your core thesis in the opening line",
        "Support each claim with one concrete data point",
        "Close with a direct call-to-action to reinforce takeaway"
      ]
    };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_SCORING_MODEL ?? "gpt-4o-mini",
      input: [
        {
          role: "system",
          content: prompt.system
        },
        {
          role: "user",
          content: prompt.user
        }
      ],
      temperature: 0.2,
      max_output_tokens: 900
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenAI scoring request failed: ${response.status} ${text}`);
  }

  const data = (await response.json()) as any;
  const output = data.output?.[0]?.content?.[0]?.text ?? data.output_text?.[0];
  if (typeof output !== "string") {
    throw new Error("Unexpected OpenAI response format");
  }

  try {
    return JSON.parse(output) as ScoringResponse;
  } catch (error) {
    throw new Error(`Failed to parse scoring JSON: ${(error as Error).message}`);
  }
}
