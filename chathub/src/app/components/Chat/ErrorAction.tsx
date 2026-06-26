import { FC, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { ConversationContext } from '~app/context'
import { ChatError, ErrorCode } from '~utils/errors'
import Button, { Props as ButtonProps } from '../Button'

const ActionButton: FC<ButtonProps> = (props) => {
  return <Button {...props} size="small" className="font-medium underline" color="primary" />
}

const ErrorAction: FC<{ error: ChatError }> = ({ error }) => {
  const conversation = useContext(ConversationContext)
  const { t } = useTranslation()

  if (error.code === ErrorCode.API_KEY_NOT_SET) {
    return (
      <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">
        <ActionButton text={t('Get OpenRouter API Key')} />
      </a>
    )
  }
  if (error.code === ErrorCode.CONVERSATION_LIMIT) {
    return <ActionButton text="Restart" onClick={() => conversation?.reset()} />
  }
  if (
    error.code === ErrorCode.NETWORK_ERROR ||
    (error.code === ErrorCode.UNKOWN_ERROR && error.message.includes('Failed to fetch'))
  ) {
    return (
      <div>
        <p className="ml-2 text-secondary-text text-sm">{t('Please check your network connection')}</p>
      </div>
    )
  }

  return null
}

export default ErrorAction
