export type EnablerType = 'vgs' | 'basis-theory' | 'turnkey'

export interface EnablerConfig {
  type: EnablerType
  apiKey: string
  environment: 'sandbox' | 'production'
  trid?: string
}

export interface CardStepSession {
  id: string
  enablerType: EnablerType
  status: 'created' | 'card_entered' | 'verified' | 'failed'
  cardLast4?: string
  trid?: string
  agentId?: string
  createdAt: string
  updatedAt: string
}

export interface TridRegistration {
  id: string
  enablerType: EnablerType
  companyName: string
  trid: string
  status: 'pending' | 'active' | 'revoked'
  createdAt: string
}

export interface AgentEnrollment {
  id: string
  trid: string
  agentName: string
  keyid: string
  status: 'pending' | 'enrolled' | 'revoked'
  createdAt: string
}

export interface SandboxConfig {
  testCard: string
  testCode: string
  testTrid: string
}