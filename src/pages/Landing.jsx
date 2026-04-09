import React from 'react'
import { Link } from 'react-router-dom'
import { Mic, MapPin, Zap, ChefHat } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useTranslation } from '../utils/useTranslation'

function Landing() {
  const { user } = useStore()
  const { t } = useTranslation()
  
  const features = [
    { icon: <Mic size={32} color="var(--accent)" />, title: t('voiceOrdering'), desc: t('voiceOrderingDesc') },
    { icon: <MapPin size={32} color="var(--secondary)" />, title: t('nearbyVendors'), desc: t('nearbyVendorsDesc') },
    { icon: <Zap size={32} color="var(--success)" />, title: t('fastDelivery'), desc: t('fastDeliveryDesc') },
    { icon: <ChefHat size={32} color="var(--danger)" />, title: t('forVendors'), desc: t('forVendorsDesc') }
  ]

  return (
    <div className="fade-in">
      {/* Hero Section */}
      <section style={{ 
        minHeight: '70vh', 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center', 
        alignItems: 'center',
        textAlign: 'center',
        padding: '2rem',
        position: 'relative'
      }}>
        <div style={{ position: 'absolute', top: '10%', left: '20%', width: '300px', height: '300px', background: 'var(--accent)', filter: 'blur(150px)', opacity: 0.2, borderRadius: '50%', zIndex: -1 }}></div>
        <div style={{ position: 'absolute', bottom: '10%', right: '20%', width: '300px', height: '300px', background: 'var(--secondary)', filter: 'blur(150px)', opacity: 0.2, borderRadius: '50%', zIndex: -1 }}></div>

        <h1 style={{ fontSize: '5.5rem', marginBottom: '0.5rem', fontWeight: 800, letterSpacing: '2px' }}>
          KIN<span className="text-gradient">ZAP</span>
        </h1>
        <p style={{ fontSize: '1.5rem', color: 'var(--text-main)', maxWidth: '600px', marginBottom: '1rem', fontWeight: 600 }}>
          {t('tagline')}
        </p>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)', maxWidth: '600px', marginBottom: '2.5rem', lineHeight: 1.6 }}>
          {t('landingDesc')}
        </p>
        
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {user ? (
            <Link to={user.role === 'vendor' ? '/vendor' : '/home'} className="btn-primary" style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>
              {t('goToDashboard')}
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn-primary" style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>
                {t('getStarted')}
              </Link>
              <Link to="/login" className="btn-secondary" style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>
                {t('login')}
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="container" style={{ padding: '4rem 1rem' }}>
        <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '3rem' }}>{t('whyKinzap')} <span className="text-gradient">KINZAP?</span></h2>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '2rem' 
        }}>
          {features.map((feature, i) => (
            <div key={i} className="glass-panel" style={{ textAlign: 'center', padding: '2rem', transition: 'transform 0.3s ease' }}>
              <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '50%' }}>
                  {feature.icon}
                </div>
              </div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>{feature.title}</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.5 }}>{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Landing
