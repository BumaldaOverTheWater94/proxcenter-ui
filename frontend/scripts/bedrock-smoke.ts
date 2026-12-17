/** Run one billable synthetic request without printing credentials, prompts or output. */
import { bedrockChat, bedrockModels } from '../src/lib/ai/bedrock/client'
import { collectTurn } from '../src/lib/ai/bedrock/collect'
import { bedrockConfig } from '../src/lib/ai/bedrock/settings'
import type { Wire } from '../src/lib/ai/bedrock/request'

async function run() {
  const [service, api] = (process.env.BEDROCK_TEST_SURFACE ?? '').split('-')
  const mode = process.env.BEDROCK_TEST_MODE ?? 'text'
  const model = process.env.BEDROCK_TEST_MODEL
  const stream = process.env.BEDROCK_TEST_STREAM === '1'
  const key = process.env.AWS_BEARER_TOKEN_BEDROCK
  if (
    !model ||
    !['runtime', 'mantle'].includes(service) ||
    !['chat', 'responses', 'messages', 'converse', 'invoke'].includes(api)
  ) {
    throw new Error('Select a service, API and model')
  }
  const config = bedrockConfig(
    { bedrockService: service, bedrockRegion: 'us-east-1', bedrockKey: key, bedrockIam: !key },
    'smoke'
  )
  const signal = AbortSignal.timeout(45000)
  if (mode === 'list') {
    if (!(await bedrockModels(config, signal)).includes(model)) throw new Error('Model missing from catalog')
    return
  }
  const input: Wire = {
    model: api + '/' + model,
    max_tokens: mode === 'tool' && ['chat', 'responses'].includes(api) ? 512 : 128,
    messages: [{ role: 'user', content: 'Reply only OK.' }]
  }
  if (mode === 'tool') {
    input.messages[0].content = 'Call the locate tool once with {"city":"Paris"}. Do not answer in words.'
    input.tools = [
      {
        type: 'function',
        function: {
          name: 'locate',
          description: 'Locate a city',
          parameters: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] }
        }
      }
    ]
  } else if (mode === 'image') {
    const png =
      'iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAIAAADYYG7QAAAAQUlEQVR4nO3OQQ0AMBAEofNvupWx8yBBAHf3YvYDISEhoZj9QEhISChmPxASEhKK2Q+EhISEYvYDISEhoZj9oB368AX3eWaj93YAAAAASUVORK5CYII='
    input.messages[0].content = [
      { type: 'text', text: 'Reply in one word with the main color shown.' },
      { type: 'image_url', image_url: { url: 'data:image/png;base64,' + png } }
    ]
  }
  let text = ''
  const result = stream
    ? await collectTurn(
        config,
        input,
        part => {
          text += part
        },
        signal
      )
    : await bedrockChat(config, input, signal)
  const message = result.choices[0].message
  if (mode === 'tool') {
    const call = message.tool_calls?.[0]?.function
    if (call?.name !== 'locate' || JSON.parse(call.arguments).city !== 'Paris') throw new Error('Unexpected tool call')
  } else {
    const answer = String(message.content ?? '').toLowerCase()
    if (stream && !text) throw new Error('Missing streamed text')
    if (!answer.includes(mode === 'image' ? 'blue' : 'ok') || answer.includes('<reasoning>'))
      throw new Error('Unexpected answer')
  }
}

run()
  .then(() => console.log('Bedrock check passed'))
  .catch(error => {
    console.error(error instanceof Error ? error.message : 'Bedrock request failed')
    process.exitCode = 1
  })
