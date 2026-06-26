import { getAuthState, getBackendChatUrl } from '~services/auth'
import { ChatError, ErrorCode } from '~utils/errors'
import { AbstractBot, SendMessageParams } from '../abstract-bot'

type MessageContentItem =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }

type MessageContent = string | MessageContentItem[]

type Message =
  | { role: 'system'; content: MessageContent }
  | { role: 'user'; content: MessageContent }
  | { role: 'assistant'; content: string }

interface ConversationContext {
  messages: Message[]
}

const CONTEXT_SIZE = 9

interface CloseAIConfig {
  model: string
  provider: 'closeai' | 'openrouter'
}

export class CloseAIBot extends AbstractBot {
  private conversationContext?: ConversationContext
  private config: CloseAIConfig

  constructor(config: CloseAIConfig) {
    super()
    this.config = config
  }

  private async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const base64 = reader.result as string
        resolve(base64)
      }
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  buildMessages(prompt: string, image?: File): Promise<Message[]> {
    return new Promise(async (resolve) => {
      const contextMessages = this.conversationContext!.messages.slice(-(CONTEXT_SIZE + 1))
      if (image) {
        const imageUrl = await this.fileToBase64(image)
        const content: MessageContentItem[] = [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: imageUrl } },
        ]
        resolve([...contextMessages, { role: 'user', content }])
      } else {
        resolve([...contextMessages, { role: 'user', content: prompt }])
      }
    })
  }

  async doSendMessage(params: SendMessageParams) {
    const auth = await getAuthState()
    if (!auth.isLoggedIn || !auth.token) {
      throw new ChatError('Please login first', ErrorCode.API_KEY_NOT_SET)
    }

    if (!this.conversationContext) {
      this.conversationContext = { messages: [] }
    }

    const userMessage: Message = params.image
      ? {
          role: 'user',
          content: [
            { type: 'text', text: params.rawUserInput || params.prompt },
            { type: 'image_url', image_url: { url: await this.fileToBase64(params.image) } },
          ],
        }
      : { role: 'user', content: params.rawUserInput || params.prompt }

    this.conversationContext.messages.push(userMessage)

    let done = false
    let resultContent = ''

    const finish = () => {
      done = true
      params.onEvent({ type: 'DONE' })
      this.conversationContext!.messages.push({ role: 'assistant', content: resultContent })
    }

    try {
      const messages = await this.buildMessages(params.prompt, params.image)
      const requestUrl = getBackendChatUrl()
      const requestBody = {
        model: this.config.model,
        messages,
        stream: true,
        provider: this.config.provider,
      }

      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + auth.token,
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error('API error: ' + response.status + ' ' + response.statusText + ' - ' + errorText)
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body')

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        if (params.signal?.aborted) break
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') continue
            try {
              const json = JSON.parse(data)
              const content = json.choices[0]?.delta?.content
              if (content) {
                resultContent += content
                params.onEvent({ type: 'UPDATE_ANSWER', data: { text: resultContent } })
              }
            } catch {}
          }
        }
      }
    } catch (error) {
      throw error
    } finally {
      if (!done) finish()
    }
  }

  resetConversation() {
    this.conversationContext = undefined
  }

  get name() {
    return this.config.model
  }

  get supportsImageInput() {
    return true
  }
}
