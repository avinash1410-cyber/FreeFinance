export type Citation = {
  title: string;
  publisher: string;
  url: string;
  published_at: string | null;
  retrieved_at: string | null;
  source_type: string;
  page?: number;
};

export type AssistantResponse = {
  response: string;
  mode: "quick";
  company_slug: string;
  citations: Citation[];
  calculations: Array<{ name: string; formula: string; result: string | null; inputs: Array<{ name: string; value: string; source: string }>; limitations: string[] }>;
  data_status: string;
  limitations: string[];
};

const API_URL = import.meta.env.VITE_ASSISTANT_API_URL || "http://localhost:8010/api/assistant/chat/";

export async function askAssistant(input: { query: string; company_slug: string }): Promise<AssistantResponse> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await response.json();
  if (!response.ok) {
    const detail = data.detail || Object.values(data).flat().join(" ") || "The assistant request failed.";
    throw new Error(String(detail));
  }
  return data as AssistantResponse;
}
