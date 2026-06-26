import { defaults } from 'lodash-es'
import Browser from 'webextension-polyfill'
import { BotId } from '~app/bots'
import { ALL_IN_ONE_PAGE_ID, CHATBOTS } from '~app/consts'

export enum ClaudeModel {
  'claude-sonnet-4.6' = 'claude-sonnet-4-6',
}

export enum GPTtestModel {
  'gpt-5.5' = 'gpt-5.5',
}

export enum GeminiModel {
  'gemini-3' = 'gemini-3-flash-preview',
}

export enum DeepseekModel {
  'deepseek-v4' = 'deepseek/deepseek-v4',
}

export enum GrokModel {
  'grok-4.20' = 'x-ai/grok-4.20-non-reasoning',
}

export enum QianwenModel {
  'qwen3.6-plus' = 'qwen/qwen3.6-plus',
}

const userConfigWithDefaultValue = {
  startupPage: ALL_IN_ONE_PAGE_ID,
  enabledBots: Object.keys(CHATBOTS).slice(0, 6) as BotId[],

  claudeModel: ClaudeModel['claude-sonnet-4.6'],
  gptTestModel: GPTtestModel['gpt-5.5'],
  deepseekModel: DeepseekModel['deepseek-v4'],
  geminiModel: GeminiModel['gemini-3'],
  grokModel: GrokModel['grok-4.20'],
  qianwenModel: QianwenModel['qwen3.6-plus'],
}

export type UserConfig = typeof userConfigWithDefaultValue

export async function getUserConfig(): Promise<UserConfig> {
  const result = await Browser.storage.sync.get(Object.keys(userConfigWithDefaultValue))
  return defaults(result, userConfigWithDefaultValue)
}

export async function updateUserConfig(updates: Partial<UserConfig>) {
  console.debug('update configs', updates)
  await Browser.storage.sync.set(updates)
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) {
      await Browser.storage.sync.remove(key)
    }
  }
}
