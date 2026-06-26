import Browser from 'webextension-polyfill'

const BACKEND_BASE = 'https://aimergent.cn/api'

export interface AuthState {
  isLoggedIn: boolean
  institution: string
  studentName: string
  token: string
}

const DEFAULT_AUTH: AuthState = {
  isLoggedIn: false,
  institution: '',
  studentName: '',
  token: '',
}

export async function getAuthState(): Promise<AuthState> {
  const result = await Browser.storage.local.get('authState')
  return result.authState || DEFAULT_AUTH
}

export async function saveAuthState(state: AuthState): Promise<void> {
  await Browser.storage.local.set({ authState: state })
}

export async function clearAuthState(): Promise<void> {
  await Browser.storage.local.set({ authState: DEFAULT_AUTH })
}

export async function login(institution: string, studentName: string): Promise<AuthState> {
  const resp = await fetch(`${BACKEND_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ institution, student_name: studentName }),
  })

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: 'Network error' }))
    throw new Error(err.detail || `Login failed: ${resp.status}`)
  }

  const data = await resp.json()
  const authState: AuthState = {
    isLoggedIn: true,
    institution,
    studentName,
    token: data.token,
  }
  await saveAuthState(authState)
  return authState
}

export function getBackendChatUrl(): string {
  return `${BACKEND_BASE}/chat`
}
