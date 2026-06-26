import { getUserConfig } from '~services/user-config'
import { AbstractBot, AsyncAbstractBot } from '../abstract-bot'
import { CloseAIBot } from '../closeai'

export class GrokBot extends AsyncAbstractBot {
  async initializeBot(): Promise<AbstractBot> {
    const config = await getUserConfig()
    return new CloseAIBot({ model: config.grokModel, provider: 'openrouter' })
  }
}
