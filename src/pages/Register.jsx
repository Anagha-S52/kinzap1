import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Flame, Loader2 } from 'lucide-react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import toast from 'react-hot-toast'
import { auth, db } from '../firebase/config'
import { useStore } from '../store/useStore'
import { useTranslation } from '../utils/useTranslation'

function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('customer') // 'customer', 'vendor', 'rider'
  const [loading, setLoading] = useState(false)
  
  const navigate = useNavigate()
  const { user } = useStore()
  const { t } = useTranslation()

  // Redirect if already authenticated
  React.useEffect(() => {
    if (user) {
      if (user.role === 'vendor') navigate(user.isSetupComplete ? '/vendor' : '/vendor-setup')
      else if (user.role === 'rider') navigate('/rider')
      else navigate('/home')
    }
  }, [user, navigate])

  const handleRegister = async (e) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    if (!email.trim() && !phone.trim()) {
      toast.error('Enter email or phone number')
      return
    }

    setLoading(true)

    try {
      await new Promise(resolve => setTimeout(resolve, 800)) // simulate network

      const users = JSON.parse(localStorage.getItem('kinzap_users')) || []
      
      // Check if user exists
      if (users.find(u => (u.email && u.email === email) || (u.phone && u.phone === phone))) {
        toast.error('User already exists with this email or phone')
        setLoading(false)
        return
      }

      const newUser = {
        id: Date.now().toString(),
        name,
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
        isSetupComplete: false,
        createdAt: new Date().toISOString()
      }

      users.push(newUser)
      localStorage.setItem('kinzap_users', JSON.stringify(users))
      localStorage.setItem('kinzap_current_user', JSON.stringify(newUser))

      // Update global state
      useStore.getState().setUser(newUser)

      toast.success('Account created successfully')
      
      // Redirect based on role
      if (role === 'vendor') navigate('/vendor-setup')
      else if (role === 'rider') navigate('/rider')
      else navigate('/home')

    } catch (error) {
      console.error('Registration error:', error)
      toast.error('Failed to create account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container fade-in" style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      minHeight: '80vh',
      padding: '2rem 1rem'
    }}>
      <div className="glass-panel" style={{ 
        width: '100%', 
        maxWidth: '550px', 
        padding: '3rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Abstract decoration */}
        <div style={{ position: 'absolute', top: '10%', left: '-15%', width: '150px', height: '150px', background: 'var(--primary)', filter: 'blur(80px)', opacity: 0.3, borderRadius: '50%' }}></div>
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem', zIndex: 1, position: 'relative' }}>
          <Flame size={48} color="var(--accent)" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '2rem', fontWeight: 'bold' }}>{t('joinKinzap')}</h2>
          <p style={{ color: 'var(--text-muted)' }}>{t('registerSubtitle')}</p>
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

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', zIndex: 1, position: 'relative' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>{t('fullName')}</label>
            <input 
              type="text" 
              required 
              placeholder="John Doe" 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>{t('emailAddress')} (Optional)</label>
              <input 
                type="email" 
                placeholder="email@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Phone Number (Optional)</label>
              <input 
                type="tel" 
                placeholder="9876543210" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>{t('confirmPassword')}</label>
              <input 
                type="password" 
                required 
                placeholder="••••••••" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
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
            {loading ? <Loader2 size={20} className="spin" /> : t('createAccount')}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--text-muted)', zIndex: 1, position: 'relative' }}>
          {t('haveAccount')}{' '}
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            {t('login')}
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register
