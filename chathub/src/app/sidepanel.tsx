import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import './i18n'
import SidePanelPage from './pages/SidePanelPage'
import LoginPage from './pages/LoginPage'
import { getAuthState } from '~services/auth'
import './base.scss'
import './sidepanel.css'

function SidePanelApp() {
  const [checked, setChecked] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    getAuthState().then((auth) => {
      setLoggedIn(auth.isLoggedIn)
      setChecked(true)
    })
  }, [])

  if (!checked) return null
  if (!loggedIn) return <LoginPage onLoginSuccess={() => location.reload()} />
  return <SidePanelPage />
}

const container = document.getElementById('app')!
const root = createRoot(container)
root.render(<SidePanelApp />)
