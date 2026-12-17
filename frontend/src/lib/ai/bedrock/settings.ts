import type { BedrockConfig } from './route'
import { origin } from './route'

export function bedrockConfig(settings: Record<string, unknown>, tenantId: string): BedrockConfig {
  const region = String(settings.bedrockRegion || 'us-east-1').trim()
  const service = settings.bedrockService ?? 'runtime'
  if (service !== 'runtime' && service !== 'mantle') throw new Error('Select Runtime or Mantle')

  const iam = settings.bedrockIam === true
  const key = typeof settings.bedrockKey === 'string' ? settings.bedrockKey.trim() : ''
  if (iam) {
    // Only a server operator can grant a tenant access to the server's role.
    const tenants = (process.env.PROXCENTER_BEDROCK_IAM_TENANTS || '').split(',').map(id => id.trim())
    if (!tenantId || !tenants.includes(tenantId)) throw new Error('Bedrock IAM is disabled for this tenant')
  } else if (!key) {
    throw new Error('A Bedrock API key is required')
  }

  const config: BedrockConfig = {
    region,
    service,
    auth: iam ? { type: 'iam' } : { type: 'key', key }
  }
  origin(config)
  return config
}
