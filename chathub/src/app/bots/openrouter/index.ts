// OpenRouter bot is no longer used directly.
// All requests now go through the backend at aimergent.cn.
// This file is kept for import compatibility but the class is unused.

import { AbstractBot, SendMessageParams } from '../abstract-bot'

export class OpenRouterBot extends AbstractBot {
  async doSendMessage(_params: SendMessageParams) {
    throw new Error('OpenRouterBot is deprecated. Use CloseAIBot with backend proxy.')
  }
  resetConversation() {}
}
