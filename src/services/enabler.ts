import { EnablerConfig, CardStepSession, TridRegistration, AgentEnrollment, SandboxConfig } from '../types.js'

const SANDBOX: SandboxConfig = {
  testCard: '4111 1111 1111 1111',
  testCode: '123456',
  testTrid: '40010092347',
}

const sessions = new Map<string, CardStepSession>()
const trids = new Map<string, TridRegistration>()
const enrollments = new Map<string, AgentEnrollment>()

export function createCardStepSession(enablerType: string): CardStepSession {
  const session: CardStepSession = {
    id: crypto.randomUUID(),
    enablerType: enablerType as any,
    status: 'created',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  sessions.set(session.id, session)
  return session
}

export function getCardStepSession(id: string): CardStepSession | undefined {
  return sessions.get(id)
}

export function updateCardStepSession(id: string, updates: Partial<CardStepSession>): CardStepSession | null {
  const session = sessions.get(id)
  if (!session) return null
  Object.assign(session, updates, { updatedAt: new Date().toISOString() })
  sessions.set(id, session)
  return session
}

export function registerTrid(enablerType: string, companyName: string): TridRegistration {
  const trid: TridRegistration = {
    id: crypto.randomUUID(),
    enablerType: enablerType as any,
    companyName,
    trid: SANDBOX.testTrid,
    status: 'active',
    createdAt: new Date().toISOString(),
  }
  trids.set(trid.id, trid)
  return trid
}

export function getTrid(id: string): TridRegistration | undefined {
  return trids.get(id)
}

export function listTrids(): TridRegistration[] {
  return Array.from(trids.values())
}

export function enrollAgent(trid: string, agentName: string): AgentEnrollment {
  const enrollment: AgentEnrollment = {
    id: crypto.randomUUID(),
    trid,
    agentName,
    keyid: crypto.randomUUID(),
    status: 'enrolled',
    createdAt: new Date().toISOString(),
  }
  enrollments.set(enrollment.id, enrollment)
  return enrollment
}

export function getEnrollment(id: string): AgentEnrollment | undefined {
  return enrollments.get(id)
}

export function listEnrollments(): AgentEnrollment[] {
  return Array.from(enrollments.values())
}

export function getSandboxConfig(): SandboxConfig {
  return SANDBOX
}

export function getEnablerInfo(type: string): any {
  const info: Record<string, any> = {
    'vgs': {
      name: 'VGS (Very Good Security)',
      docs: 'https://www.verygoodsecurity.com/docs',
      cardModel: 'Hosted fields (VGS Collect)',
      pciScope: 'SAQ A',
      supportedCards: 'Visa, Mastercard, Amex',
      testCard: SANDBOX.testCard,
    },
    'basis-theory': {
      name: 'Basis Theory',
      docs: 'https://developers.basistheory.com',
      cardModel: 'Elements (React components)',
      pciScope: 'SAQ A',
      supportedCards: 'Visa, Mastercard, Amex, Discover',
      testCard: SANDBOX.testCard,
    },
    'turnkey': {
      name: 'Turnkey',
      docs: 'https://docs.turnkey.com',
      cardModel: 'Embedded wallet',
      pciScope: 'SAQ A-EP',
      supportedCards: 'Visa, Mastercard',
      testCard: SANDBOX.testCard,
    },
  }
  return info[type] || null
}

export function listEnablers(): string[] {
  return ['vgs', 'basis-theory', 'turnkey']
}