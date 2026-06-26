import { getUserConfig } from '~services/user-config'
import { AbstractBot, AsyncAbstractBot } from '../abstract-bot'
import { CloseAIBot } from '../closeai'

export class GPTtestBot extends AsyncAbstractBot {
  async initializeBot(): Promise<AbstractBot> {
    const config = await getUserConfig()
    const model = config.gptTestModel || 'gpt-4-turbo'
    return new CloseAIBot({ model, provider: 'closeai' })
  }
}
