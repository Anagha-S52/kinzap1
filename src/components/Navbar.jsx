import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, User, Sun, Moon, Languages } from 'lucide-react'
import logoImg from '../assets/logo.jpeg'
import { useStore } from '../store/useStore'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase/config'
import { useTranslation } from '../utils/useTranslation'

function Navbar() {
  const { user, authLoading, setUser, theme, toggleTheme, uiLang, toggleUiLang } = useStore()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const handleLogout = () => {
    localStorage.removeItem('kinzap_current_user')
    setUser(null)
    navigate('/')
  }

  // Skeleton placeholder for auth buttons while loading
  const renderNavSkeleton = () => (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
      <div className="nav-skeleton" style={{ width: '64px', height: '36px', borderRadius: '9999px' }} />
      <div className="nav-skeleton" style={{ width: '90px', height: '36px', borderRadius: '9999px' }} />
    </div>
  )

  return (
    <nav className="glass-panel" style={{ 
      margin: '1rem', 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center',
      padding: '1rem 2rem',
      position: 'sticky',
      top: '1rem',
      zIndex: 50,
      transition: 'all 0.3s ease'
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        <img 
          src={logoImg} 
          alt="KINZAP Logo" 
          style={{ 
            height: '45px', 
            width: 'auto', 
            objectFit: 'contain',
            borderRadius: '8px',
            background: 'white', // Ensure JPEG handles transparency nicely
            padding: '2px',
            mixBlendMode: theme === 'dark' ? 'lighten' : 'normal'
          }} 
        />
        <span style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '1px' }} className="text-gradient">
          KINZAP
        </span>
      </Link>

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', transition: 'all 0.3s ease' }}>
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
            border: '1px solid var(--glass-border)',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            color: theme === 'dark' ? '#FCD34D' : '#6366F1'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'rotate(20deg) scale(1.1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'rotate(0) scale(1)'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Language Toggle */}
        <button
          onClick={toggleUiLang}
          aria-label="Toggle language"
          style={{
            height: '38px',
            padding: '0 0.75rem',
            borderRadius: '9999px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.35rem',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid var(--glass-border)',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            color: 'var(--text-main)',
            fontSize: '0.8rem',
            fontWeight: 700,
            fontFamily: 'var(--font-heading)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Languages size={16} />
          {uiLang === 'en' ? 'ಕನ್ನಡ' : 'EN'}
        </button>

        {authLoading ? renderNavSkeleton() : user ? (
          <>
            <Link to={user.role === 'vendor' ? '/vendor' : '/home'} style={{ fontWeight: 600 }}>
              {t('dashboard')}
            </Link>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginLeft: '1rem' }}>
              <div style={{ 
                width: '32px', 
                height: '32px', 
                borderRadius: '50%', 
                background: 'rgba(255, 107, 0, 0.1)', 
                border: '1px solid var(--accent)',
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                fontSize: '1rem',
                lineHeight: 1
              }}>
                {user.role === 'vendor' ? '👨‍🍳' : user.role === 'rider' ? '🛵' : '🧑'}
              </div>
              <button onClick={handleLogout} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
                <LogOut size={18} /> {t('logout')}
              </button>
            </div>
          </>
        ) : (
          <>
            <Link to="/login" style={{ fontWeight: 600, color: 'var(--text-muted)', transition: 'color 0.2s', padding: '0.5rem 1rem' }} className="hover-text-accent">
              {t('login')}
            </Link>
            <Link to="/register" className="btn-primary">
              {t('register')}
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}

export default Navbar
