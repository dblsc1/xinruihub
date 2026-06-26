import { getUserConfig } from '~/services/user-config'
import { AbstractBot, AsyncAbstractBot } from '../abstract-bot'
import { CloseAIBot } from '../closeai'

export class ClaudeBot extends AsyncAbstractBot {
  async initializeBot(): Promise<AbstractBot> {
    const config = await getUserConfig()
    return new CloseAIBot({ model: config.claudeModel, provider: 'closeai' })
  }
}
