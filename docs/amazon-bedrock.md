# Amazon Bedrock for the AI assistant

Choose **Settings → AI → Amazon Bedrock** in a tenant with AI Insights enabled. Select Bedrock Runtime or Bedrock Mantle, enter the AWS Region, then select the authentication method.

The capacity forecast and optimization plan use the tenant's selected model for their explanations. Both cards show the model and Amazon Bedrock when inference succeeds. Existing rule-based fallbacks remain available if the call fails or the reply cannot be used.

- **Bedrock API key** uses the tenant's encrypted key. The settings response masks it. Leave that mask unchanged to keep the existing key, or clear the field to remove it.
- **AWS IAM (SigV4)** requires an operator to set `PROXCENTER_BEDROCK_IAM_TENANTS` to a comma-separated list of allowed tenant IDs in the server environment. Grant only trusted tenants access to the server's AWS identity. Configure credentials, an AWS profile or a workload role there. The browser never receives the signing credentials. A missing API key does not switch the request to IAM.

Select the **API** and type or select a model ID. The form adds the prefix shown in the table. **Refresh models** uses the Runtime foundation model and inference profile catalogs or the Mantle model list. You can enter an ID manually when listing is restricted. **Test connection** makes a billable inference call. Save the settings and enable the assistant.

The examples below use `us-east-1`. Choose a model your account can invoke in the selected region. The prefix picks the API and is removed before the request. Keep the remaining ID intact, including any inference profile prefix or version suffix.

| Service | API | Model setting |
| --- | --- | --- |
| Runtime | InvokeModel / InvokeModelWithResponseStream | `invoke/us.anthropic.claude-haiku-4-5-20251001-v1:0` |
| Runtime | Converse / ConverseStream | `converse/us.amazon.nova-lite-v1:0` |
| Runtime | Chat Completions | `chat/openai.gpt-oss-20b-1:0` |
| Runtime | Responses | `responses/us.openai.gpt-5.4` |
| Runtime | Messages | `messages/us.anthropic.claude-haiku-4-5-20251001-v1:0` |
| Mantle | Chat Completions | `chat/openai.gpt-oss-20b` |
| Mantle | Responses | `responses/openai.gpt-oss-20b` |
| Mantle | Messages | `messages/anthropic.claude-haiku-4-5` |

For image input on Chat Completions or Responses, try `us.openai.gpt-5.4` on Runtime or `openai.gpt-5.4` on Mantle. Keep the API prefix in the model field. Mantle automatically uses `/openai/v1` for hosted GPT-5 and GPT-6 models. GPT-OSS uses `/v1` on Mantle and accepts text only.

InvokeModel supports Claude and Amazon Nova request bodies. Use Converse for other compatible model families. Streaming uses AWS event streams for InvokeModel and Converse and server-sent events for the other APIs. Model support for tools and image input varies. The adapter sends inline PNG, JPEG, GIF or WebP images without fetching external URLs. Audio and bidirectional speech are outside this integration.

The server builds the regional AWS hostname, rejects redirects and signs requests with the `bedrock` or `bedrock-mantle` service name in IAM mode. API key mode uses a bearer token except for Messages, which uses `x-api-key`. Responses requests set `store` to `false`.

The chat widget supports text and a single image attachment per turn. Only attach data your organization permits sending to the configured AWS service. The assistant sends the current conversation and relevant infrastructure context. The existing tenant and role checks, action proposals and approval flow still apply. Page analyses use the same provider and region.

## Focused verification

Run the following from `frontend` with the usual Vitest test database.

```sh
npx vitest run src/lib/ai/bedrock src/app/api/v1/ai src/app/api/v1/settings/ai \
  src/lib/ai/complete.test.ts src/lib/ai/settingsSecrets.test.ts \
  src/components/settings/BedrockSettings.test.tsx src/hooks/useAISettings.test.tsx \
  src/components/layout/shared/AIChatWidget.test.tsx
```

For an optional billable check set `AWS_BEARER_TOKEN_BEDROCK` in the environment, or leave it unset and allow the synthetic tenant `smoke` for this command only to test the server's credential chain.

```sh
PROXCENTER_BEDROCK_IAM_TENANTS=smoke BEDROCK_TEST_SURFACE=runtime-converse \
  BEDROCK_TEST_MODEL=us.amazon.nova-lite-v1:0 BEDROCK_TEST_STREAM=1 \
  node --import tsx scripts/bedrock-smoke.ts
```

Use `runtime` or `mantle` followed by a hyphen and the API prefix. Supply the ID without its prefix, set `BEDROCK_TEST_STREAM=0` for a regular response, or set `BEDROCK_TEST_MODE` to `tool`, `image` or `list`. The script validates a synthetic answer or proposed tool call without executing tools or printing model output.
