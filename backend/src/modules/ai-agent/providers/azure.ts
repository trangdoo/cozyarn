import { LlmMessage, LlmProvider, LlmResponse, LlmToolDefinition } from '../core/types';

export class AzureOpenAiProvider implements LlmProvider {
  private readonly endpoint = (process.env.AZURE_OPENAI_ENDPOINT || '').replace(/\/+$/, '');
  private readonly apiKey = process.env.AZURE_OPENAI_API_KEY || '';
  private readonly apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-10-21';
  private readonly deployment = process.env.AZURE_OPENAI_CHAT_DEPLOYMENT || 'gpt-4o';

  isConfigured(): boolean {
    return Boolean(this.endpoint && this.apiKey);
  }

  async chat(messages: LlmMessage[], tools: LlmToolDefinition[]): Promise<LlmResponse> {
    if (!this.isConfigured()) {
      const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
      return {
        content: `Xin chào! Trợ lý CozyYarn đang ở chế độ Local Fallback (chưa cấu hình AZURE_OPENAI_API_KEY). Câu hỏi của bạn: "${lastUser.slice(0, 120)}". Bạn có thể xem sản phẩm tại /shop hoặc chính sách đổi trả tại /chinh-sach/doi-tra.`,
        toolCalls: [],
      };
    }

    const url = `${this.endpoint}/openai/deployments/${encodeURIComponent(this.deployment)}/chat/completions?api-version=${encodeURIComponent(this.apiVersion)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        messages,
        ...(tools.length > 0 ? { tools, tool_choice: 'auto' } : {}),
        temperature: 0.3,
        max_tokens: 1024,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Azure OpenAI error ${res.status}: ${body.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: Array<{
            id: string;
            function: { name: string; arguments: string };
          }>;
        };
      }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const msg = json.choices?.[0]?.message;
    const toolCalls = (msg?.tool_calls || []).map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      argumentsJson: tc.function.arguments || '{}',
    }));

    return {
      content: msg?.content ?? null,
      toolCalls,
      usage: json.usage
        ? {
            promptTokens: json.usage.prompt_tokens ?? 0,
            completionTokens: json.usage.completion_tokens ?? 0,
          }
        : undefined,
    };
  }
}
