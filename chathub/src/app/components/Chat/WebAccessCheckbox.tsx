import { FC, memo } from 'react'
import { BotId } from '~app/bots'

interface Props {
  botId: BotId
}

// Web Access feature is disabled - all bots now use OpenRouter API
const WebAccessCheckbox: FC<Props> = () => {
  return null
}

export default memo(WebAccessCheckbox)
