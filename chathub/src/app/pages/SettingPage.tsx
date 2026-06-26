import { motion } from 'framer-motion'
import { FC, PropsWithChildren, useCallback, useEffect, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { useTranslation } from 'react-i18next'
import Button from '~app/components/Button'
import Select from '~app/components/Select'
import EnabledBotsSettings from '~app/components/Settings/EnabledBotsSettings'
import ExportDataPanel from '~app/components/Settings/ExportDataPanel'
import ShortcutPanel from '~app/components/Settings/ShortcutPanel'
import { ALL_IN_ONE_PAGE_ID, CHATBOTS } from '~app/consts'
import {
  ClaudeModel,
  DeepseekModel,
  GeminiModel,
  GPTtestModel,
  GrokModel,
  QianwenModel,
  UserConfig,
  getUserConfig,
  updateUserConfig,
} from '~services/user-config'
import { getAuthState, clearAuthState, AuthState } from '~services/auth'
import { getVersion } from '~utils'
import PagePanel from '../components/Page'

const ChatBotSettingPanel: FC<PropsWithChildren<{ title: string }>> = (props) => {
  return (
    <div className="flex flex-col gap-1 border border-primary-border px-5 py-4 rounded-lg shadow-sm">
      <p className="font-bold text-md">{props.title}</p>
      {props.children}
    </div>
  )
}

function SettingPage() {
  const { t } = useTranslation()
  const [userConfig, setUserConfig] = useState<UserConfig | undefined>(undefined)
  const [authState, setAuthState] = useState<AuthState | undefined>(undefined)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    getUserConfig().then((config) => setUserConfig(config))
    getAuthState().then((auth) => setAuthState(auth))
  }, [])

  const updateConfigValue = useCallback(
    (update: Partial<UserConfig>) => {
      setUserConfig({ ...userConfig!, ...update })
      setDirty(true)
    },
    [userConfig],
  )

  const save = useCallback(async () => {
    await updateUserConfig(userConfig!)
    setDirty(false)
    toast.success('Saved')
    setTimeout(() => location.reload(), 500)
  }, [userConfig])

  const handleLogout = useCallback(async () => {
    await clearAuthState()
    toast.success('Logged out')
    setTimeout(() => location.reload(), 500)
  }, [])

  if (!userConfig || !authState) {
    return null
  }

  return (
    <PagePanel title={`${t('Settings')} (v${getVersion()})`}>
      <div className="flex flex-col gap-5 mt-3 mb-10 px-10">
        {/* Account Info */}
        <div className="flex flex-col gap-2 max-w-[700px]">
          <p className="font-bold text-lg">Account</p>
          <div className="flex flex-col gap-2 border border-primary-border px-5 py-4 rounded-lg shadow-sm">
            {authState.isLoggedIn ? (
              <div className="flex flex-row items-center justify-between">
                <div>
                  <p className="text-sm">
                    <span className="font-medium">Institution:</span> {authState.institution}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Student:</span> {authState.studentName}
                  </p>
                </div>
                <Button color="flat" size="small" text="Logout" onClick={handleLogout} />
              </div>
            ) : (
              <p className="text-sm text-secondary-text">Not logged in. Please restart the extension.</p>
            )}
          </div>
        </div>

        <div>
          <p className="font-bold mb-2 text-lg">{t('Startup page')}</p>
          <div className="w-[200px]">
            <Select
              options={[
                { name: 'All-In-One', value: ALL_IN_ONE_PAGE_ID },
                ...Object.entries(CHATBOTS).map(([botId, bot]) => ({ name: bot.name, value: botId })),
              ]}
              value={userConfig.startupPage}
              onChange={(v) => updateConfigValue({ startupPage: v })}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 max-w-[700px]">
          <p className="font-bold text-lg">{t('Chatbots')}</p>
          <EnabledBotsSettings userConfig={userConfig} updateConfigValue={updateConfigValue} />
        </div>

        {/* Model Selection */}
        <div className="flex flex-col gap-5 w-fit max-w-[700px]">
          <p className="font-bold text-lg">Model Selection</p>

          <ChatBotSettingPanel title="Claude">
            <Select
              options={Object.entries(ClaudeModel).map(([k, v]) => ({ name: k, value: v }))}
              value={userConfig.claudeModel}
              onChange={(v) => updateConfigValue({ claudeModel: v })}
            />
          </ChatBotSettingPanel>

          <ChatBotSettingPanel title="GPT">
            <Select
              options={Object.entries(GPTtestModel).map(([k, v]) => ({ name: k, value: v }))}
              value={userConfig.gptTestModel}
              onChange={(v) => updateConfigValue({ gptTestModel: v })}
            />
          </ChatBotSettingPanel>

          <ChatBotSettingPanel title="Deepseek">
            <Select
              options={Object.entries(DeepseekModel).map(([k, v]) => ({ name: k, value: v }))}
              value={userConfig.deepseekModel}
              onChange={(v) => updateConfigValue({ deepseekModel: v })}
            />
          </ChatBotSettingPanel>

          <ChatBotSettingPanel title="Gemini">
            <Select
              options={Object.entries(GeminiModel).map(([k, v]) => ({ name: k, value: v }))}
              value={userConfig.geminiModel}
              onChange={(v) => updateConfigValue({ geminiModel: v })}
            />
          </ChatBotSettingPanel>

          <ChatBotSettingPanel title="Grok">
            <Select
              options={Object.entries(GrokModel).map(([k, v]) => ({ name: k, value: v }))}
              value={userConfig.grokModel}
              onChange={(v) => updateConfigValue({ grokModel: v })}
            />
          </ChatBotSettingPanel>

          <ChatBotSettingPanel title="Qianwen">
            <Select
              options={Object.entries(QianwenModel).map(([k, v]) => ({ name: k, value: v }))}
              value={userConfig.qianwenModel}
              onChange={(v) => updateConfigValue({ qianwenModel: v })}
            />
          </ChatBotSettingPanel>
        </div>

        <ShortcutPanel />
        <ExportDataPanel />
      </div>
      {dirty && (
        <motion.div
          className="sticky bottom-0 w-full bg-primary-background border-t-2 border-primary-border px-5 py-4 drop-shadow flex flex-row items-center justify-center"
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          transition={{ type: 'tween', ease: 'easeInOut' }}
        >
          <Button color="primary" size="small" text={t('Save changes')} onClick={save} className="py-2" />
        </motion.div>
      )}
      <Toaster position="bottom-center" />
    </PagePanel>
  )
}

export default SettingPage
