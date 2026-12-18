import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto'

export type ActivityCollection = {
  insertOne(document: Record<string, unknown>): Promise<unknown>
}

const algorithm = 'aes-256-gcm'
const ivLength = 12

export const encrypt = (value: unknown, masterKey?: string) => {
  if (!masterKey) return value
  const key = createHash('sha256').update(masterKey).digest()
  const iv = randomBytes(ivLength)
  const cipher = createCipheriv(algorithm, key, iv)
  const plaintext = typeof value === 'string' ? value : JSON.stringify(value)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return [iv.toString('hex'), cipher.getAuthTag().toString('hex'), encrypted.toString('hex')].join(':')
}

export const decrypt = (value: unknown, masterKey?: string) => {
  if (!masterKey || typeof value !== 'string') return value
  try {
    const [ivHex, tagHex, encryptedHex] = value.split(':')
    if (!ivHex || !tagHex || !encryptedHex) return 'DECRYPTION_FAILED'
    const key = createHash('sha256').update(masterKey).digest()
    const decipher = createDecipheriv(algorithm, key, Buffer.from(ivHex, 'hex'))
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'))
    const plaintext = Buffer.concat([decipher.update(Buffer.from(encryptedHex, 'hex')), decipher.final()]).toString('utf8')
    try { return JSON.parse(plaintext) as unknown } catch { return plaintext }
  } catch {
    return 'DECRYPTION_FAILED'
  }
}

export class ActivityLogger {
  private readonly startedAt = Date.now()
  private readonly stats = { messagesSent: 0, messagesReceived: 0, errors: 0, commandsExecuted: 0 }

  constructor(private readonly collection?: ActivityCollection, private readonly encryptionKey?: string) {}

  async log(type: 'sent' | 'recv' | 'error' | 'command', data: unknown) {
    if (type === 'sent') this.stats.messagesSent++
    else if (type === 'recv') this.stats.messagesReceived++
    else if (type === 'command') this.stats.commandsExecuted++
    else this.stats.errors++

    if (!this.collection) return
    try {
      await this.collection.insertOne({
        type,
        timestamp: new Date(),
        data: encrypt(data, this.encryptionKey)
      })
    } catch {
      // Logging failures must not interrupt WhatsApp message processing.
    }
  }

  getMetrics() {
    return {
      ...this.stats,
      uptime: Math.floor((Date.now() - this.startedAt) / 1000),
      memory: process.memoryUsage().rss / 1024 / 1024
    }
  }
}
