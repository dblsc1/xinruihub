import { ClaudeBot } from './claude'
import { DeepseekBot } from './deepseek'
import { GeminiBot } from './gemini-api'
import { GPTtestBot } from './gpttest'
import { GrokBot } from './grok'
import { QianwenBot } from './qianwen'

export type BotId =
  | 'claude'
  | 'qianwen'
  | 'grok'
  | 'gemini'
  | 'gpttest'
  | 'deepseek'

export function createBotInstance(botId: BotId) {
  switch (botId) {
    case 'claude':
      return new ClaudeBot()
    case 'qianwen':
      return new QianwenBot()
    case 'grok':
      return new GrokBot()
    case 'gemini':
      return new GeminiBot()
    case 'gpttest':
      return new GPTtestBot()
    case 'deepseek':
      return new DeepseekBot()
  }
}

export type BotInstance = ReturnType<typeof createBotInstance>
