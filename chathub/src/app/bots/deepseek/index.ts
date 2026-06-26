import { getUserConfig } from '~services/user-config'
import { AbstractBot, AsyncAbstractBot } from '../abstract-bot'
import { CloseAIBot } from '../closeai'

export class DeepseekBot extends AsyncAbstractBot {
  async initializeBot(): Promise<AbstractBot> {
    const config = await getUserConfig()
    const model = config.deepseekModel || 'deepseek/deepseek-chat'
    return new CloseAIBot({ model, provider: 'openrouter' })
  }
}
