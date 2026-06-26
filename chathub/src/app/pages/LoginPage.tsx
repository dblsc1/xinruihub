import { motion } from 'framer-motion'
import { FC, useCallback, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import Button from '~app/components/Button'
import { Input } from '~app/components/Input'
import { login } from '~services/auth'

interface LoginPageProps {
  onLoginSuccess: () => void
}

const LoginPage: FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [institution, setInstitution] = useState('')
  const [studentName, setStudentName] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = useCallback(async () => {
    if (!institution.trim() || !studentName.trim()) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    try {
      await login(institution.trim(), studentName.trim())
      toast.success('Login successful!')
      setTimeout(() => onLoginSuccess(), 300)
    } catch (err: any) {
      toast.error(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }, [institution, studentName, onLoginSuccess])

  return (
    <div className="flex items-center justify-center h-screen bg-primary-background">
      <motion.div
        className="flex flex-col gap-5 p-8 border border-primary-border rounded-xl shadow-lg bg-primary-background w-[380px]"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex flex-col gap-1 items-center">
          <p className="text-2xl font-bold">XinruiHub</p>
          <p className="text-sm text-secondary-text">AI Learning Platform</p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Institution</label>
            <Input
              placeholder="Enter institution name"
              value={institution}
              onChange={(e) => setInstitution(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Student Name</label>
            <Input
              placeholder="Enter your name"
              value={studentName}
              onChange={(e) => setStudentName(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            />
          </div>
        </div>

        <Button
          color="primary"
          size="small"
          text={loading ? 'Logging in...' : 'Login'}
          onClick={handleLogin}
          className="w-full py-2"
        />
      </motion.div>
      <Toaster position="bottom-center" />
    </div>
  )
}

export default LoginPage
