'use client'

import type { Dispatch, SetStateAction } from 'react'

import { Autocomplete, Button, MenuItem, Stack, TextField } from '@mui/material'
import { useTranslations } from 'next-intl'

import type { AISettingsState } from '@/hooks/useAISettings'

type Props = {
  settings: AISettingsState
  setSettings: Dispatch<SetStateAction<AISettingsState>>
  models: string[]
  loading: boolean
  refresh: () => void
}

const routes = {
  converse: 'Converse',
  invoke: 'InvokeModel',
  chat: 'Chat Completions',
  responses: 'Responses',
  messages: 'Messages'
}

export default function BedrockSettings({ settings, setSettings, models, loading, refresh }: Props) {
  const t = useTranslations('settings')
  const mantle = settings.bedrockService === 'mantle'
  const prefix = /^(invoke|converse|chat|messages|responses)\//.exec(settings.bedrockModel)
  const api = prefix?.[1] ?? (mantle ? 'chat' : 'converse')
  const model = settings.bedrockModel.slice(prefix?.[0].length ?? 0)
  const update = (patch: Partial<AISettingsState>) => setSettings(current => ({ ...current, ...patch }))

  return (
    <Stack gap={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
        <TextField
          fullWidth
          select
          label={t('bedrockService')}
          value={settings.bedrockService}
          onChange={event => {
            const service = event.target.value === 'mantle' ? 'mantle' : 'runtime'

            update({
              bedrockService: service,
              bedrockModel: service === 'mantle' ? 'chat/openai.gpt-oss-20b' : 'converse/us.amazon.nova-lite-v1:0'
            })
          }}
        >
          <MenuItem value='runtime'>Bedrock Runtime</MenuItem>
          <MenuItem value='mantle'>Bedrock Mantle</MenuItem>
        </TextField>
        <TextField
          fullWidth
          label={t('bedrockRegion')}
          value={settings.bedrockRegion}
          onChange={event => update({ bedrockRegion: event.target.value })}
        />
      </Stack>
      <TextField
        select
        fullWidth
        label={t('apiAuthentication')}
        value={settings.bedrockIam ? 'iam' : 'key'}
        onChange={event => update({ bedrockIam: event.target.value === 'iam' })}
        helperText={settings.bedrockIam ? t('bedrockIamHelp') : undefined}
      >
        <MenuItem value='key'>{t('bedrockKey')}</MenuItem>
        <MenuItem value='iam'>AWS IAM (SigV4)</MenuItem>
      </TextField>
      {!settings.bedrockIam && (
        <TextField
          fullWidth
          label={t('bedrockKey')}
          type='password'
          autoComplete='new-password'
          value={settings.bedrockKey}
          onChange={event => update({ bedrockKey: event.target.value })}
        />
      )}
      <TextField
        fullWidth
        select
        label='API'
        value={api}
        onChange={event => update({ bedrockModel: event.target.value + '/' + model })}
      >
        {Object.entries(routes)
          .filter(([id]) => !mantle || !['invoke', 'converse'].includes(id))
          .map(([id, label]) => (
            <MenuItem key={id} value={id}>
              {label}
            </MenuItem>
          ))}
      </TextField>
      <Autocomplete
        freeSolo
        options={models}
        loading={loading}
        inputValue={model}
        value={model}
        onInputChange={(_, value, reason) => {
          if (reason !== 'reset') update({ bedrockModel: api + '/' + value })
        }}
        renderInput={params => <TextField {...params} label={t('modelLabel')} helperText={t('bedrockModelHelp')} />}
      />
      <Button
        variant='outlined'
        sx={{ alignSelf: 'flex-start' }}
        onClick={refresh}
        disabled={loading}
        startIcon={<i className='ri-refresh-line' />}
      >
        {t('refreshModels')}
      </Button>
    </Stack>
  )
}
