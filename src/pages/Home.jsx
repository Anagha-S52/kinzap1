import React, { useState, useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useStore } from '../store/useStore'
import VoiceBot from '../components/VoiceBot'
import { MapPin, Plus, Minus, CreditCard, Banknote, Wallet, Loader2, CheckCircle2, Search, Star, Clock, ChevronRight, X, ShoppingBag, UtensilsCrossed, LocateFixed, Volume2 } from 'lucide-react'
import { speak } from '../utils/voice'
import { collection, addDoc, serverTimestamp, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '../utils/useTranslation'

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// Fix default leaf icon issue in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Available cities for quick picks
const POPULAR_CITIES = ['Delhi', 'Mumbai', 'Bangalore', 'Hyderabad', 'Kolkata', 'Pune']

function Home() {
  const { user, authLoading, vendors, addToCart, cart, updateCartQty, clearCart, voiceLanguage, uiLang, orders } = useStore()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [selectedVendor, setSelectedVendor] = useState(null)
  const [search, setSearch] = useState('')
  const [locationInput, setLocationInput] = useState('')
  const [activeCity, setActiveCity] = useState('')
  
  // Temporary quantity for pre-adding
  const [tempQty, setTempQty] = useState({}) // '' means all cities
  
  // Payment Modal States
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [isPaying, setIsPaying] = useState(false)
  
  // Customer Live Orders
  const [customerOrders, setCustomerOrders] = useState([])

  useEffect(() => {
    if (selectedVendor) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedVendor]);

  // ─── Route Protection ───
  useEffect(() => {
    if (authLoading) return // Wait for auth to resolve
    if (!user) {
      navigate('/login', { replace: true })
      return
    }
    // Role-based redirect
    if (user.role === 'vendor') {
      navigate(user.isSetupComplete ? '/vendor' : '/vendor-setup', { replace: true })
    } else if (user.role === 'rider') {
      navigate('/rider', { replace: true })
    }
  }, [user, authLoading, navigate])

  // Filter vendors by city first, then by search
  const filteredVendors = useMemo(() => {
    let result = vendors

    // City filter
    if (activeCity) {
      result = result.filter(v =>
        v.city.toLowerCase() === activeCity.toLowerCase()
      )
    }

    // Search filter (name, tags, menu items)
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(v =>
        v.name.toLowerCase().includes(q) ||
        v.tags.some(t => t.toLowerCase().includes(q)) ||
        v.menu.some(m => m.name.toLowerCase().includes(q))
      )
    }

    return result
  }, [vendors, activeCity, search])

  // Map center based on active city
  const mapCenter = useMemo(() => {
    if (activeCity && filteredVendors.length > 0) {
      return filteredVendors[0].location
    }
    return [20.5937, 78.9629] // India center
  }, [activeCity, filteredVendors])

  const mapZoom = activeCity ? 11 : 5

  useEffect(() => {
    if (!user) return;
    const userOrds = orders.filter(o => o.customerId === user.id);
    userOrds.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    setCustomerOrders(userOrds);
  }, [user, orders]);

  const handleDetectVendors = () => {
    const trimmed = locationInput.trim()
    if (!trimmed) {
      toast.error('Please enter a location')
      return
    }
    // Check if city exists in available cities
    const found = POPULAR_CITIES.find(c => c.toLowerCase().includes(trimmed.toLowerCase()))
    if (found) {
      setActiveCity(found)
      toast.success(`Showing vendors in ${found}`)
    } else {
      setActiveCity(trimmed)
      toast(`Searching for vendors in "${trimmed}"...`, { icon: '🔍' })
    }
  }

  const handleCityPick = (city) => {
    if (activeCity === city) {
      setActiveCity('')
      setLocationInput('')
    } else {
      setActiveCity(city)
      setLocationInput(city)
    }
  }

  const handleManualAdd = (item) => {
    const qty = tempQty[item.id] || 1
    // addToCart will increment if item exists, checking useStore logic:
    // Wait, let's just add it via addToCart, which natively handles summing if it exists (wait, useStore's addToCart sets qty? Let me check useStore: existing sets qty, not sums! I'll fix this locally by first looking up cart)
    const existing = cart.find(c => c.id === item.id)
    if (existing) {
      updateCartQty(item.id, qty) // this just adds exactly 1 in useStore, wait useStore updateCartQty adds the delta.
      // Wait, updateCartQty(item.id, delta). Yes! 
      updateCartQty(item.id, qty)
    } else {
      addToCart({ ...item, qty, total: item.price * qty })
    }
    
    speak(`${t('addedItem')} ${qty} ${item.name}`, voiceLanguage)
    setTempQty(p => ({ ...p, [item.id]: 1 }))
  }

  const handleManualIncrement = (item) => {
    updateCartQty(item.id, 1)
    const active = cart.find(c => c.id === item.id)
    const newQty = active ? active.qty + 1 : 1
    speak(`${t('addedItem')} ${newQty} ${item.name}`, voiceLanguage)
  }

  const handleManualDecrement = (item) => {
    const active = cart.find(c => c.id === item.id)
    if (active && active.qty === 1) {
      speak(`${t('removedItem')} ${item.name}`, voiceLanguage)
    } else if (active) {
      speak(`${t('nowHave')} ${active.qty - 1} ${item.name}`, voiceLanguage)
    }
    updateCartQty(item.id, -1)
  }

  const handleTempQtyInc = (id) => {
    setTempQty(prev => ({ ...prev, [id]: (prev[id] || 1) + 1 }))
  }

  const handleTempQtyDec = (id) => {
    setTempQty(prev => ({ ...prev, [id]: Math.max(1, (prev[id] || 1) - 1) }))
  }

  const speakCartSummary = () => {
    if (cart.length === 0) {
      speak(t('cartEmpty'), voiceLanguage)
      return
    }
    const itemsText = cart.map(c => `${c.qty} ${c.name}`).join(', ')
    const totalText = `${t('totalIs')} ${cartTotal} ${t('rupees')}`
    speak(`${t('cartSummary')} ${itemsText}. ${totalText}.`, voiceLanguage)
  }

  const handleVoiceOrderConfirm = (items) => {
    items.forEach(item => addToCart(item));
  }

  const handleProceedClick = () => {
    if (!user) {
      toast.error('Please log in to place an order.')
      return
    }
    if (!selectedVendor) {
      toast.error('Please select a vendor first.')
      return
    }
    setShowPaymentModal(true)
  }

  const handleConfirmPayment = async () => {
    setIsPaying(true)
    
    try {
      const total = cart.reduce((s, i) => s + i.total, 0);
      const payloadData = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        customerId: user.id,
        customerName: user.name || "Customer",
        customerContact: user.phone || user.email,
        vendorId: selectedVendor.id,
        vendorName: selectedVendor.name,
        items: cart.map(c => ({ id: c.id, name: c.name, price: c.price, qty: c.qty, total: c.total })),
        total,
        status: 'placed',
        paymentMethod,
        createdAt: new Date().toISOString()
      }
      
      if (paymentMethod === 'UPI') {
        setShowPaymentModal(false)
        setIsPaying(false)
        clearCart()
        navigate('/payment-upi', { state: { orderData: payloadData } })
        return;
      }
      
      if (paymentMethod === 'Wallet') {
        await new Promise(resolve => setTimeout(resolve, 1500))
      }

      // Add to localStorage orders mock backend
      const existingOrders = JSON.parse(localStorage.getItem('kinzap_orders')) || [];
      existingOrders.push(payloadData);
      localStorage.setItem('kinzap_orders', JSON.stringify(existingOrders));
      useStore.getState().setOrders(existingOrders);
      
      clearCart()
      setShowPaymentModal(false)
      
      navigate('/order-success', { 
        state: { orderData: payloadData } 
      })
      
    } catch (err) {
      console.error('Order placement failed:', err)
      toast.error("Failed to place order. Please try again.")
    } finally {
      setIsPaying(false)
    }
  }

  const cartTotal = cart.reduce((s, i) => s + i.total, 0)

  // Don't render dashboard content while auth is resolving or user is not a customer
  if (authLoading || !user || user.role !== 'customer') {
    return null
  }

  return (
    <div className="container fade-in" style={{ padding: '2rem 1rem' }}>

      {!selectedVendor ? (
        <>
          {/* ─── Hero Section ─── */}
          <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 800, marginBottom: '0.5rem' }}>
          {t('discoverStreetFood')} <span className="text-gradient">{t('streetFood')}</span> {t('nearYou')}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '500px', margin: '0 auto 1.5rem' }}>
          {t('homeSubtitle')}
        </p>
      </div>

      {/* ─── Location Input ─── */}
      <div style={{
        maxWidth: '700px',
        margin: '0 auto 1.5rem',
        display: 'flex',
        gap: '0.75rem',
        alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <LocateFixed
            size={18}
            style={{
              position: 'absolute',
              left: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--accent)',
              pointerEvents: 'none'
            }}
          />
          <input
            id="location-input"
            type="text"
            placeholder={t('enterLocation')}
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleDetectVendors()}
            style={{
              width: '100%',
              padding: '0.9rem 1rem 0.9rem 2.75rem',
              borderRadius: '0.75rem 0 0 0.75rem',
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-main)',
              fontSize: '1rem',
              backdropFilter: 'blur(16px)',
              transition: 'border-color 0.3s'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--glass-border)'}
          />
        </div>
        <button
          id="detect-vendors-btn"
          onClick={handleDetectVendors}
          className="btn-primary"
          style={{
            padding: '0.9rem 1.5rem',
            borderRadius: '0 0.75rem 0.75rem 0',
            whiteSpace: 'nowrap',
            fontWeight: 700,
            fontSize: '0.95rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <MapPin size={18} /> {t('detectVendors')}
        </button>
      </div>

      {/* ─── City Quick Picks ─── */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '0.5rem',
        marginBottom: '2rem'
      }}>
        {POPULAR_CITIES.map(city => (
          <button
            key={city}
            onClick={() => handleCityPick(city)}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '2rem',
              fontSize: '0.85rem',
              fontWeight: 600,
              background: activeCity === city
                ? 'linear-gradient(135deg, var(--accent), var(--secondary))'
                : 'rgba(255,255,255,0.06)',
              color: activeCity === city ? 'white' : 'var(--text-muted)',
              border: activeCity === city
                ? 'none'
                : '1px solid var(--glass-border)',
              cursor: 'pointer',
              transition: 'all 0.25s ease'
            }}
          >
            {city}
          </button>
        ))}
        {activeCity && (
          <button
            onClick={() => { setActiveCity(''); setLocationInput(''); }}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '2rem',
              fontSize: '0.85rem',
              fontWeight: 600,
              background: 'rgba(239, 68, 68, 0.15)',
              color: 'var(--danger)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}
          >
            <X size={14} /> {t('clear')}
          </button>
        )}
      </div>

      {/* ─── Search Bar ─── */}
      <div style={{
        position: 'relative',
        maxWidth: '600px',
        margin: '0 auto 2rem'
      }}>
        <Search
          size={18}
          style={{
            position: 'absolute',
            left: '1.1rem',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            pointerEvents: 'none'
          }}
        />
        <input
          id="vendor-search"
          type="text"
          placeholder={t('searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '0.85rem 2.75rem 0.85rem 3rem',
            borderRadius: '9999px',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-main)',
            fontSize: '0.95rem',
            backdropFilter: 'blur(16px)',
            boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
            transition: 'border-color 0.3s, box-shadow 0.3s'
          }}
          onFocus={(e) => {
            e.target.style.borderColor = 'var(--accent)'
            e.target.style.boxShadow = '0 4px 24px rgba(255, 38, 0, 0.12)'
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'var(--glass-border)'
            e.target.style.boxShadow = '0 4px 24px rgba(0,0,0,0.2)'
          }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            style={{
              position: 'absolute',
              right: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '50%',
              width: '26px',
              height: '26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-muted)'
            }}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* ─── Results Header ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>
          {activeCity
            ? `${t('restaurantsIn')} ${activeCity}`
            : search
              ? `${t('resultsFor')} "${search}"`
              : t('allRestaurants')}
        </h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {filteredVendors.length} {filteredVendors.length !== 1 ? t('restaurants') : t('restaurant')}
        </span>
      </div>

      {/* ─── Vendor Cards Grid ─── */}
      {filteredVendors.length === 0 ? (
        <div className="glass-panel" style={{
          textAlign: 'center',
          padding: '4rem 2rem',
          color: 'var(--text-muted)'
        }}>
          <UtensilsCrossed size={56} style={{ opacity: 0.3, marginBottom: '1.5rem' }} />
          <h3 style={{ fontSize: '1.3rem', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
            {t('noVendorsFound')}
          </h3>
          <p style={{ fontSize: '0.95rem', marginBottom: '1.5rem' }}>
            {t('trySearching')}
          </p>
          <button
            onClick={() => { setActiveCity(''); setSearch(''); setLocationInput(''); }}
            className="btn-secondary"
            style={{ padding: '0.75rem 2rem' }}
          >
            {t('showAll')}
          </button>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {filteredVendors.map(v => (
            <div
              key={v.id}
              className="vendor-card"
              style={{
                borderRadius: '1.25rem',
                overflow: 'hidden',
                background: 'var(--glass-bg)',
                border: selectedVendor?.id === v.id
                  ? '2px solid var(--accent)'
                  : '1px solid var(--glass-border)',
                cursor: 'pointer',
                transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: selectedVendor?.id === v.id
                  ? '0 0 30px rgba(255, 38, 0, 0.15)'
                  : 'var(--glass-shadow)'
              }}
              onClick={() => setSelectedVendor(v)}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-6px) scale(1.02)'
                e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.5)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)'
                e.currentTarget.style.boxShadow = selectedVendor?.id === v.id
                  ? '0 0 30px rgba(255, 38, 0, 0.15)'
                  : 'var(--glass-shadow)'
              }}
            >
              {/* Hero Image */}
              <div style={{ height: '180px', overflow: 'hidden', position: 'relative' }}>
                <img
                  src={v.heroImage}
                  alt={v.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transition: 'transform 0.5s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'scale(1.08)'}
                  onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                />
                <div style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '60%',
                  background: 'linear-gradient(transparent, rgba(8,8,8,0.9))',
                  pointerEvents: 'none'
                }} />
                {/* Delivery badge */}
                <div style={{
                  position: 'absolute',
                  top: '0.75rem',
                  right: '0.75rem',
                  background: 'rgba(0,0,0,0.7)',
                  backdropFilter: 'blur(8px)',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.8rem',
                  fontWeight: 600
                }}>
                  <Clock size={13} /> {v.deliveryTime}
                </div>
                {/* City badge */}
                <div style={{
                  position: 'absolute',
                  top: '0.75rem',
                  left: '0.75rem',
                  background: 'rgba(255, 38, 0, 0.85)',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '2rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}>
                  <MapPin size={11} /> {v.city}
                </div>
              </div>

              {/* Card Content */}
              <div style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, lineHeight: 1.3 }}>
                    {v.name}
                  </h3>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    background: 'rgba(34, 197, 94, 0.15)',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '0.35rem',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: 'var(--success)',
                    flexShrink: 0
                  }}>
                    <Star size={13} fill="var(--success)" /> {v.rating}
                  </div>
                </div>

                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: '0 0 0.75rem' }}>
                  {v.reviews} {t('reviews')}
                </p>

                {/* Tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                  {v.tags.map((tag, i) => (
                    <span key={i} style={{
                      background: 'rgba(255, 123, 0, 0.1)',
                      border: '1px solid rgba(255, 123, 0, 0.2)',
                      padding: '0.15rem 0.6rem',
                      borderRadius: '2rem',
                      fontSize: '0.75rem',
                      color: 'var(--secondary)',
                      fontWeight: 500
                    }}>
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Food items with images — Top 2 */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
                  {v.menu.slice(0, 2).map(m => (
                    <div key={m.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      background: 'rgba(255,255,255,0.04)',
                      padding: '0.4rem',
                      borderRadius: '0.6rem'
                    }}>
                      <img
                        src={m.image}
                        alt={m.name}
                        style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '0.5rem',
                          objectFit: 'cover',
                          flexShrink: 0
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block' }}>{m.name}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--secondary)', fontWeight: 700 }}>₹{m.price}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <button
                  className="btn-primary"
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    borderRadius: '0.75rem'
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedVendor(v)
                  }}
                >
                  {t('viewMenu')} <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Map Section ─── */}
      <div style={{
        height: '300px',
        borderRadius: '1.5rem',
        overflow: 'hidden',
        boxShadow: 'var(--glass-shadow)',
        marginBottom: '2rem'
      }}>
        <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '100%', width: '100%' }} key={`${mapCenter[0]}-${mapCenter[1]}-${mapZoom}`}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          {filteredVendors.map(v => (
            <Marker key={v.id} position={v.location} eventHandlers={{ click: () => setSelectedVendor(v) }}>
              <Popup>{v.name} — {v.city}</Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* ─── Active Orders Tracker ─── */}
      {customerOrders.length > 0 && (
        <div className="glass-panel" style={{ borderLeft: '4px solid var(--accent)', marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>{t('liveOrders')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {customerOrders.map(o => (
              <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '0.75rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{o.vendorName} <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>#{o.id.slice(-4).toUpperCase()}</span></h4>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)' }}>{o.items.map(i=>i.qty+'x '+i.name).join(', ')} • ₹{o.total}</p>
                </div>
                <div>
                  {o.status === 'placed' && <span style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem 1rem', borderRadius: '2rem', fontSize: '0.9rem' }}>{t('pending')}</span>}
                  {o.status === 'accepted' && <span style={{ background: 'rgba(34, 197, 94, 0.2)', color: 'var(--success)', padding: '0.5rem 1rem', borderRadius: '2rem', fontSize: '0.9rem', fontWeight: 'bold' }}>{t('accepted')}</span>}
                  {o.status === 'out_for_delivery' && <span style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#60A5FA', padding: '0.5rem 1rem', borderRadius: '2rem', fontSize: '0.9rem', fontWeight: 'bold' }}>Out for Delivery 🛵</span>}
                  {o.status === 'rejected' && <span style={{ background: 'rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '0.5rem 1rem', borderRadius: '2rem', fontSize: '0.9rem', fontWeight: 'bold' }}>{t('rejected')}</span>}
                  {(o.status === 'completed' || o.status === 'delivered') && <span style={{ background: 'transparent', color: 'var(--text-muted)', padding: '0.5rem 1rem', borderRadius: '2rem', fontSize: '0.9rem' }}>{t('completed')}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
        </>
      ) : (
        <div className="fade-in" style={{ width: '100%', maxWidth: '900px', margin: '0 auto' }}>
          {/* Back button */}
          <button
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' })
              setSelectedVendor(null)
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-main)',
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: 600,
              padding: '0.6rem 1rem',
              marginBottom: '1.5rem',
              borderRadius: '2rem',
              transition: 'all 0.2s',
              width: 'fit-content'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
          >
            ← {t('backToRestaurants') || 'Back to Restaurants'}
          </button>

          <div
            className="glass-panel vendor-detail-panel"
            style={{
              width: '100%',
              borderRadius: '1.5rem',
              padding: '0',
              animation: 'slideUp 0.35s ease-out',
              background: 'rgba(18, 18, 18, 0.97)',
              border: '1px solid var(--glass-border)',
              overflow: 'hidden'
            }}
          >
            {/* Vendor Hero */}
            <div style={{ position: 'relative', height: '200px', overflow: 'hidden', borderRadius: '1.5rem 1.5rem 0 0' }}>
              <img
                src={selectedVendor.heroImage}
                alt={selectedVendor.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(transparent 30%, rgba(18,18,18,0.97) 100%)',
              }} />
              <div style={{ position: 'absolute', bottom: '1rem', left: '1.5rem', right: '1.5rem' }}>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }} className="text-gradient">
                  {selectedVendor.name}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem', color: 'var(--text-muted)', fontSize: '0.9rem', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--success)', fontWeight: 600 }}>
                    <Star size={14} fill="var(--success)" /> {selectedVendor.rating}
                  </span>
                  <span>({selectedVendor.reviews} {t('reviews')})</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={14} /> {selectedVendor.deliveryTime}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <MapPin size={14} /> {selectedVendor.city}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {/* Voice Bot */}
              <div style={{ marginBottom: '1.5rem' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                  {t('voiceOrderHint')}
                </p>
                <VoiceBot vendorMenu={selectedVendor.menu} onOrderConfirmed={handleVoiceOrderConfirm} directCartMode={true} />
              </div>

              {/* Menu Items — Card Grid */}
              <h3 style={{ marginBottom: '1.25rem', fontSize: '1.2rem' }}>
                <UtensilsCrossed size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                {t('fullMenu')}
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '1.25rem'
              }}>
                {selectedVendor.menu.map(m => {
                  const cartItem = cart.find(c => c.id === m.id)
                  return (
                    <div
                      key={m.id}
                      className="vendor-card"
                      style={{
                        background: 'rgba(255,255,255,0.05)',
                        borderRadius: '1rem',
                        overflow: 'hidden',
                        border: cartItem
                          ? '1px solid rgba(34, 197, 94, 0.4)'
                          : '1px solid rgba(255,255,255,0.06)',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)'
                        e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.4)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      {/* Food Image */}
                      <div style={{ height: '120px', overflow: 'hidden', position: 'relative' }}>
                        <img
                          src={m.image}
                          alt={m.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            transition: 'transform 0.4s ease'
                          }}
                          onMouseEnter={(e) => e.target.style.transform = 'scale(1.1)'}
                          onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                        />
                        {cartItem && (
                          <div style={{
                            position: 'absolute',
                            top: '0.5rem',
                            right: '0.5rem',
                            background: 'var(--success)',
                            color: 'white',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            fontWeight: 700
                          }}>
                            {cartItem.qty}
                          </div>
                        )}
                      </div>

                      {/* Card Body */}
                      <div style={{ padding: '0.85rem' }}>
                        <h4 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 700 }}>
                          {m.name}
                        </h4>
                        <p style={{
                          margin: '0 0 0.75rem',
                          color: 'var(--secondary)',
                          fontWeight: 800,
                          fontSize: '1.05rem'
                        }}>
                          ₹{m.price}
                        </p>

                        {cartItem ? (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            background: 'rgba(34, 197, 94, 0.1)',
                            padding: '0.35rem',
                            borderRadius: '2rem',
                            border: '1px solid var(--success)'
                          }}>
                            <button
                              onClick={() => handleManualDecrement(m)}
                              style={{
                                width: '30px',
                                height: '30px',
                                borderRadius: '50%',
                                background: 'transparent',
                                color: 'var(--text-main)',
                                border: 'none',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              <Minus size={14} />
                            </button>
                            <span style={{ fontWeight: 'bold', minWidth: '24px', textAlign: 'center', fontSize: '1rem', color: 'var(--success)' }}>
                              {cartItem.qty}
                            </span>
                            <button
                              onClick={() => handleManualIncrement(m)}
                              style={{
                                width: '30px',
                                height: '30px',
                                borderRadius: '50%',
                                background: 'var(--success)',
                                color: 'white',
                                border: 'none',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: 'rgba(0,0,0,0.3)',
                              padding: '0.2rem',
                              borderRadius: '2rem'
                            }}>
                              <button
                                onClick={() => handleTempQtyDec(m.id)}
                                style={{
                                  width: '28px', height: '28px', borderRadius: '50%',
                                  background: 'rgba(255,255,255,0.1)', color: 'var(--text-main)',
                                  border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center'
                                }}
                              >
                                <Minus size={12} />
                              </button>
                              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                                {tempQty[m.id] || 1}
                              </span>
                              <button
                                onClick={() => handleTempQtyInc(m.id)}
                                style={{
                                  width: '28px', height: '28px', borderRadius: '50%',
                                  background: 'rgba(255,255,255,0.1)', color: 'var(--text-main)',
                                  border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center'
                                }}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                            <button
                              onClick={() => handleManualAdd(m)}
                              className="btn-primary"
                              style={{
                                width: '100%',
                                padding: '0.4rem',
                                fontSize: '0.85rem',
                                borderRadius: '0.6rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.35rem'
                              }}
                            >
                              <Plus size={14} /> {t('addToCart')}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Cart in Panel */}
              {cart.length > 0 && (
                <div style={{
                  marginTop: '2rem',
                  background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.08), rgba(255, 123, 0, 0.05))',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  borderRadius: '1rem',
                  padding: '1.25rem'
                }}>
                  <h3 style={{ margin: '0 0 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShoppingBag size={18} /> {t('yourCart')}
                    </div>
                    <button 
                      onClick={speakCartSummary}
                      style={{
                        background: 'rgba(255,255,255,0.1)',
                        border: 'none',
                        color: 'var(--text-main)',
                        borderRadius: '50%',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      title="Read Cart Summary Aloud"
                    >
                      <Volume2 size={16} color="var(--accent)" />
                    </button>
                  </h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {cart.map((c, i) => (
                      <li
                        key={i}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '0.5rem 0',
                          borderBottom: i < cart.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                          background: c.fromVoice ? 'rgba(34, 197, 94, 0.1)' : 'transparent',
                          borderRadius: '0.25rem',
                          paddingLeft: c.fromVoice ? '0.5rem' : 0,
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <span style={{ fontWeight: c.fromVoice ? 'bold' : 'normal' }}>{c.qty}x {c.name}</span>
                        <span style={{ fontWeight: 600 }}>₹{c.total}</span>
                      </li>
                    ))}
                  </ul>
                  <div style={{
                    borderTop: '1px solid rgba(255,255,255,0.1)',
                    marginTop: '0.75rem',
                    paddingTop: '0.75rem',
                    fontWeight: 'bold',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '1.1rem'
                  }}>
                    <span>{t('total')}</span>
                    <span className="text-gradient">₹{cartTotal}</span>
                  </div>
                  <button
                    onClick={handleProceedClick}
                    className="btn-primary"
                    style={{
                      width: '100%',
                      marginTop: '1rem',
                      padding: '0.85rem',
                      fontSize: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <CreditCard size={18} /> {t('proceedToPay')} · ₹{cartTotal}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════
          PAYMENT MODAL
          ═══════════════════════════════════════════════ */}
      {showPaymentModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '500px', background: 'rgba(18,18,18,0.97)', border: '1px solid var(--glass-border)' }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>{t('choosePayment')}</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              <button 
                onClick={() => setPaymentMethod('UPI')}
                style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '0.75rem', background: paymentMethod === 'UPI' ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255,255,255,0.05)', border: paymentMethod === 'UPI' ? '1px solid var(--accent)' : '1px solid transparent', color: 'white', cursor: 'pointer', outline: 'none', transition: 'all 0.2s' }}
              >
                <div style={{ background: 'var(--accent)', padding: '0.5rem', borderRadius: '50%' }}><CreditCard size={20} /></div>
                <span style={{ fontSize: '1.1rem', fontWeight: 500 }}>{t('upiPayment')}</span>
                {paymentMethod === 'UPI' && <CheckCircle2 color="var(--accent)" style={{ marginLeft: 'auto' }} />}
              </button>

              <button 
                onClick={() => setPaymentMethod('Cash')}
                style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '0.75rem', background: paymentMethod === 'Cash' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255,255,255,0.05)', border: paymentMethod === 'Cash' ? '1px solid var(--success)' : '1px solid transparent', color: 'white', cursor: 'pointer', outline: 'none', transition: 'all 0.2s' }}
              >
                <div style={{ background: 'var(--success)', padding: '0.5rem', borderRadius: '50%' }}><Banknote size={20} /></div>
                <span style={{ fontSize: '1.1rem', fontWeight: 500 }}>{t('cashOnDelivery')}</span>
                {paymentMethod === 'Cash' && <CheckCircle2 color="var(--success)" style={{ marginLeft: 'auto' }} />}
              </button>

              <button 
                onClick={() => setPaymentMethod('Wallet')}
                style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '0.75rem', background: paymentMethod === 'Wallet' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(255,255,255,0.05)', border: paymentMethod === 'Wallet' ? '1px solid var(--accent)' : '1px solid transparent', color: 'white', cursor: 'pointer', outline: 'none', transition: 'all 0.2s' }}
              >
                <div style={{ background: 'var(--accent)', padding: '0.5rem', borderRadius: '50%' }}><Wallet size={20} /></div>
                <span style={{ fontSize: '1.1rem', fontWeight: 500 }}>{t('kinzapWallet')}</span>
                {paymentMethod === 'Wallet' && <CheckCircle2 color="var(--accent)" style={{ marginLeft: 'auto' }} />}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button onClick={() => setShowPaymentModal(false)} className="btn-secondary" style={{ flex: 1, padding: '1rem' }} disabled={isPaying}>
                {t('cancel')}
              </button>
              <button onClick={handleConfirmPayment} className="btn-primary" style={{ flex: 1, padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }} disabled={isPaying}>
                {isPaying ? <Loader2 className="animate-spin" /> : t('confirmPayment')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Home
