import claudeLogo from '~/assets/logos/anthropic.png'
import deepseekLogo from '~/assets/logos/deepseek.png'
import geminiLogo from '~/assets/logos/gemini.png'
import gptLogo from '~/assets/logos/chatgpt.svg'
import grokLogo from '~/assets/logos/grok.png'
import qianwenLogo from '~/assets/logos/qianwen.png'
import { BotId } from './bots'

export const CHATBOTS: Record<BotId, { name: string; avatar: string }> = {
  claude: {
    name: 'Claude',
    avatar: claudeLogo,
  },
  gemini: {
    name: 'Gemini',
    avatar: geminiLogo,
  },
  grok: {
    name: 'Grok',
    avatar: grokLogo,
  },
  qianwen: {
    name: 'Qianwen',
    avatar: qianwenLogo,
  },
  gpttest: {
    name: 'GPT',
    avatar: gptLogo,
  },
  deepseek: {
    name: 'Deepseek',
    avatar: deepseekLogo,
  },
}

export const CHATGPT_HOME_URL = 'https://chat.openai.com'
export const CHATGPT_API_MODELS = ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo'] as const
export const ALL_IN_ONE_PAGE_ID = 'all'

export const DEFAULT_CHATGPT_SYSTEM_MESSAGE =
  'You are ChatGPT, a large language model trained by OpenAI. Answer as concisely as possible. Knowledge cutoff: 2021-09-01. Current date: {current_date}'

export type Layout = 2 | 3 | 4 | 'imageInput' | 'twoVertical' | 'sixGrid' // twoVertical is deprecated
