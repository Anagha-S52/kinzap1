import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Flame, Loader2 } from 'lucide-react'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import toast from 'react-hot-toast'
import { auth, db } from '../firebase/config'
import { useStore } from '../store/useStore'
import { useTranslation } from '../utils/useTranslation'

function Login() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  
  const { user } = useStore()
  const { t } = useTranslation()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      await new Promise(resolve => setTimeout(resolve, 600)) // simulate network

      const users = JSON.parse(localStorage.getItem('kinzap_users')) || []
      const foundUser = users.find(u => (u.email === identifier || u.phone === identifier) && u.password === password)

      if (!foundUser) {
        toast.error('Invalid email/phone or password')
        setLoading(false)
        return
      }

      if (foundUser.role !== role) {
        toast.error('Selected role does not match your account')
        setLoading(false)
        return
      }

      localStorage.setItem('kinzap_current_user', JSON.stringify(foundUser))
      useStore.getState().setUser(foundUser)

      toast.success('Login successful')
      
      if (foundUser.role === 'vendor') {
        navigate(foundUser.isSetupComplete ? '/vendor' : '/vendor-setup')
      }
      else if (foundUser.role === 'rider') navigate('/rider')
      else navigate('/home')
      
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Failed to login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container fade-in" style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      minHeight: '80vh'
    }}>
      <div className="glass-panel" style={{ 
        width: '100%', 
        maxWidth: '450px', 
        padding: '3rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Abstract decoration */}
        <div style={{ position: 'absolute', top: '-20%', right: '-20%', width: '150px', height: '150px', background: 'var(--accent)', filter: 'blur(80px)', opacity: 0.2, borderRadius: '50%' }}></div>
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
          <Flame size={48} color="var(--accent)" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '2rem', fontWeight: 'bold' }}>{t('welcomeBack')}</h2>
          <p style={{ color: 'var(--text-muted)' }}>{t('loginSubtitle')}</p>
        </div>

        {/* Role Selector */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '0.5rem' }}>
          {['customer', 'vendor', 'rider'].map(r => (
            <button 
              key={r}
              type="button"
              onClick={() => setRole(r)}
              style={{
                flex: 1,
                padding: '0.5rem',
                borderRadius: '0.375rem',
                background: role === r ? 'var(--primary)' : 'transparent',
                color: role === r ? 'var(--accent)' : 'var(--text-muted)',
                border: `1px solid ${role === r ? 'var(--glass-border)' : 'transparent'}`,
                textTransform: 'capitalize',
                transition: 'all 0.2s',
                cursor: 'pointer'
              }}
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Email or Phone</label>
            <input 
              type="text" 
              required 
              placeholder="email or phone number" 
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>{t('password')}</label>
            <input 
              type="password" 
              required 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            className="btn-primary" 
            disabled={loading}
            style={{ 
              marginTop: '1rem', 
              width: '100%', 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              gap: '0.5rem',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? <Loader2 size={20} className="spin" /> : t('login')}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--text-muted)' }}>
          {t('noAccount')}{' '}
          <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            {t('register')}
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Login
