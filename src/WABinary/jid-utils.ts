export const S_WHATSAPP_NET = '@s.whatsapp.net'
export const OFFICIAL_BIZ_JID = '16505361212@c.us'
export const SERVER_JID = 'server@c.us'
export const PSA_WID = '0@c.us'
export const STORIES_JID = 'status@broadcast'
export const META_AI_JID = '13135550002@c.us'

export type JidServer =
	| 'c.us'
	| 'g.us'
	| 'broadcast'
	| 's.whatsapp.net'
	| 'call'
	| 'lid'
	| 'newsletter'
	| 'bot'
	| 'hosted'
	| 'hosted.lid'

export enum WAJIDDomains {
	WHATSAPP = 0,
	LID = 1,
	HOSTED = 128,
	HOSTED_LID = 129
}

export type JidWithDevice = {
	user: string
	device?: number
}

export type FullJid = JidWithDevice & {
	server: JidServer
	domainType?: number
}

export const getServerFromDomainType = (initialServer: string, domainType?: WAJIDDomains): JidServer => {
	switch (domainType) {
		case WAJIDDomains.LID:
			return 'lid'
		case WAJIDDomains.HOSTED:
			return 'hosted'
		case WAJIDDomains.HOSTED_LID:
			return 'hosted.lid'
		case WAJIDDomains.WHATSAPP:
		default:
			return initialServer as JidServer
	}
}

export const jidEncode = (user: string | number | null, server: JidServer, device?: number, agent?: number) => {
	return `${user || ''}${!!agent ? `_${agent}` : ''}${!!device ? `:${device}` : ''}@${server}`
}

export const jidDecode = (jid: string | undefined): FullJid | undefined => {
	// todo: investigate how to implement hosted ids in this case
	const sepIdx = typeof jid === 'string' ? jid.indexOf('@') : -1
	if (sepIdx < 0) {
		return undefined
	}

	const server = jid!.slice(sepIdx + 1)
	const userCombined = jid!.slice(0, sepIdx)

	const [userAgent, device] = userCombined.split(':')
	const [user, agent] = userAgent!.split('_')

	let domainType = WAJIDDomains.WHATSAPP
	if (server === 'lid') {
		domainType = WAJIDDomains.LID
	} else if (server === 'hosted') {
		domainType = WAJIDDomains.HOSTED
	} else if (server === 'hosted.lid') {
		domainType = WAJIDDomains.HOSTED_LID
	} else if (agent) {
		domainType = parseInt(agent)
	}

	return {
		server: server as JidServer,
		user: user!,
		domainType,
		device: device ? +device : undefined
	}
}

/** is the jid a user */
export const areJidsSameUser = (jid1: string | undefined, jid2: string | undefined) =>
	jidDecode(jid1)?.user === jidDecode(jid2)?.user
/** is the jid Meta AI */
export const isJidMetaAI = (jid: string | undefined) => jid?.endsWith('@bot')
/** is the jid a PN user */
export const isPnUser = (jid: string | undefined) => jid?.endsWith('@s.whatsapp.net')
/** is the jid a LID */
export const isLidUser = (jid: string | undefined) => jid?.endsWith('@lid')
/** is the jid a broadcast */
export const isJidBroadcast = (jid: string | undefined) => jid?.endsWith('@broadcast')
/** is the jid a group */
export const isJidGroup = (jid: string | undefined) => jid?.endsWith('@g.us')
/** is the jid the status broadcast */
export const isJidStatusBroadcast = (jid: string) => jid === 'status@broadcast'
/** is the jid a newsletter */
export const isJidNewsletter = (jid: string | undefined) => jid?.endsWith('@newsletter')
/** is the jid a hosted PN */
export const isHostedPnUser = (jid: string | undefined) => jid?.endsWith('@hosted')
/** is the jid a hosted LID */
export const isHostedLidUser = (jid: string | undefined) => jid?.endsWith('@hosted.lid')

const botRegexp = /^1313555\d{4}$|^131655500\d{2}$/

export const isJidBot = (jid: string | undefined) => jid && botRegexp.test(jid.split('@')[0]!) && jid.endsWith('@c.us')

export const jidNormalizedUser = (jid: string | undefined) => {
	const result = jidDecode(jid)
	if (!result) {
		return ''
	}

	const { user, server } = result
	return jidEncode(user, server === 'c.us' ? 's.whatsapp.net' : server)
}

export const transferDevice = (fromJid: string, toJid: string) => {
	const fromDecoded = jidDecode(fromJid)
	const deviceId = fromDecoded?.device || 0
	const { server, user } = jidDecode(toJid)!
	return jidEncode(user, server, deviceId)
}


const VALID_JID_SERVERS = new Set<JidServer>([
	'c.us',
	'g.us',
	'broadcast',
	's.whatsapp.net',
	'call',
	'lid',
	'newsletter',
	'bot',
	'hosted',
	'hosted.lid'
])

export type JidType = 'user' | 'group' | 'broadcast' | 'newsletter' | 'bot' | 'call'

/** Returns true only for a structurally valid JID using a known WhatsApp server domain. */
export const isJid = (jid: string | undefined): jid is string => {
	if (!jid || /\\s/.test(jid)) return false
	const separator = jid.indexOf('@')
	if (separator <= 0 || separator !== jid.lastIndexOf('@')) return false

	const decoded = jidDecode(jid)
	if (!decoded || !VALID_JID_SERVERS.has(decoded.server)) return false

	const local = jid.slice(0, separator)
	const [userAgent, device] = local.split(':')
	if (!userAgent || (device !== undefined && !/^\\d+$/.test(device))) return false

	const [user, agent] = userAgent.split('_')
	if (!user || /[@\\s:_]/.test(user)) return false
	if (agent !== undefined && !/^\\d+$/.test(agent)) return false
	if (device !== undefined && !Number.isSafeInteger(Number(device))) return false

	return true
}

/** True for PN, LID, hosted PN/LID and legacy c.us user addresses. */
export const isJidUser = (jid: string | undefined): jid is string => {
	if (!isJid(jid)) return false
	const server = jid.slice(jid.lastIndexOf('@') + 1)
	return server === 'c.us' || server === 's.whatsapp.net' || server === 'lid' || server === 'hosted' || server === 'hosted.lid'
}

/** Classifies a structurally valid WhatsApp JID without changing or normalizing it. */
export const getJidType = (jid: string | undefined): JidType | undefined => {
	if (!isJid(jid)) return undefined
	const server = jid.slice(jid.lastIndexOf('@') + 1) as JidServer
	if (server === 'g.us') return 'group'
	if (server === 'broadcast') return 'broadcast'
	if (server === 'newsletter') return 'newsletter'
	if (server === 'bot' || isJidBot(jid)) return 'bot'
	if (server === 'call') return 'call'
	return 'user'
}
