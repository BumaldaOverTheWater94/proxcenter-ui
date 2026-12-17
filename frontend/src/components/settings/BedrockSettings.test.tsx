import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'

import type { AISettingsState } from '@/hooks/useAISettings'
import BedrockSettings from './BedrockSettings'

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))

function Panel() {
  const [settings, setSettings] = useState<AISettingsState>({
    enabled: true,
    provider: 'bedrock',
    ollamaUrl: '',
    ollamaModel: '',
    openaiKey: '',
    openaiBaseUrl: '',
    openaiModel: '',
    bedrockRegion: 'us-east-1',
    bedrockModel: 'converse/example',
    bedrockKey: '',
    bedrockIam: false,
    bedrockService: 'runtime'
  })

  return <BedrockSettings settings={settings} setSettings={setSettings} models={[]} loading={false} refresh={vi.fn()} />
}

afterEach(cleanup)

describe('Bedrock settings', () => {
  it('hides the key for IAM and limits Mantle to compatible operations', async () => {
    render(<Panel />)
    expect(screen.getByLabelText('bedrockKey', { selector: 'input[type=password]' })).toBeTruthy()
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'apiAuthentication' }))
    fireEvent.click(await screen.findByRole('option', { name: 'AWS IAM (SigV4)' }))
    expect(screen.queryByLabelText('bedrockKey', { selector: 'input[type=password]' })).toBeNull()
    expect(screen.getByText('bedrockIamHelp')).toBeTruthy()
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'bedrockService' }))
    fireEvent.click(await screen.findByRole('option', { name: 'Bedrock Mantle' }))
    expect(screen.getByDisplayValue('openai.gpt-oss-20b')).toBeTruthy()
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'API' }))
    const options = await screen.findAllByRole('option')

    expect(options.map(option => option.textContent)).toEqual(['Chat Completions', 'Responses', 'Messages'])
  })
})
