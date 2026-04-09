import React, { useState, useEffect, useRef } from 'react'
import { CheckCircle2, Clock, DollarSign, Store, Loader2, XCircle, Volume2, Plus, Mic, MicOff, Trash2, ToggleLeft, ToggleRight, UtensilsCrossed, ShoppingBag } from 'lucide-react'
import VoiceBot from '../components/VoiceBot'
import { useStore } from '../store/useStore'
import { doc, getDoc, collection, query, where, onSnapshot, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useNavigate } from 'react-router-dom'
import { speak } from '../utils/voice'
import toast from 'react-hot-toast'
import { useTranslation } from '../utils/useTranslation'

function Vendor() {
  const [isAvailable, setIsAvailable] = useState(true)
  const [vendorData, setVendorData] = useState(null)
  const [loading, setLoading] = useState(true)
  const { user, voiceLanguage, setVoiceLanguage, uiLang, orders: globalOrders } = useStore()
  const navigate = useNavigate()
  const { t } = useTranslation()

  // Menu management
  const [menu, setMenu] = useState([])
  const [newDishName, setNewDishName] = useState('')
  const [newDishPrice, setNewDishPrice] = useState('')
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef(null)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }

    const fetchVendorData = async () => {
      try {
        const storedVendors = JSON.parse(localStorage.getItem('kinzap_vendors')) || {};
        const data = storedVendors[user.id] || { restaurantName: user.name, category: 'Street Food' }
        
        setVendorData(data)
        setIsAvailable(data.isAvailable !== false)
        
        // Initialize menu from vendor data or fallback to demo data
        if (data.menu && data.menu.length > 0) {
          setMenu(data.menu.map((m, i) => ({ ...m, id: m.id || `m${i}`, available: m.available !== false })))
        } else {
          setMenu([
            { id: 'm1', name: 'Samosa', price: 15, available: true },
            { id: 'm2', name: 'Aloo Tikki', price: 30, available: true },
            { id: 'm3', name: 'Chai', price: 10, available: true },
            { id: 'm4', name: 'Pani Puri', price: 25, available: true }
          ])
        }
      } catch (err) {
        console.error("Error fetching vendor data", err)
        setMenu([
          { id: 'm1', name: 'Samosa', price: 15, available: true },
          { id: 'm2', name: 'Aloo Tikki', price: 30, available: true },
          { id: 'm3', name: 'Chai', price: 10, available: true }
        ])
      } finally {
        setLoading(false)
      }
    }

    fetchVendorData()
  }, [user, navigate])

  // Real-time Orders
  const [orders, setOrders] = useState([])

  useEffect(() => {
    if (!user) return;

    const myOrders = globalOrders.filter(o => o.vendorId === user.id || (vendorData && o.vendorName === vendorData.restaurantName));
    myOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    // Check if new "placed" orders arrived since last render
    const currentPlaced = myOrders.filter(o => o.status === 'placed').map(o => o.id);
    const prevPlaced = orders.filter(o => o.status === 'placed').map(o => o.id);
    
    currentPlaced.forEach(id => {
      if (!prevPlaced.includes(id)) {
        const d = myOrders.find(o => o.id === id);
        const custName = d?.customerName || 'Customer';
        speak(`${t('newOrderFrom')} ${custName}`, voiceLanguage)
        toast.success(`${t('newOrderFrom')} ${custName}`, { icon: '🔔' })
      }
    });

    setOrders(myOrders);
  }, [user, globalOrders, vendorData])

  const updateOrderStatus = (id, status) => {
    try {
      const existingOrders = JSON.parse(localStorage.getItem('kinzap_orders')) || [];
      const updated = existingOrders.map(o => o.id === id ? { ...o, status } : o);
      localStorage.setItem('kinzap_orders', JSON.stringify(updated));
      useStore.getState().setOrders(updated);
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  const acceptOrder = async (id) => {
    try {
      updateOrderStatus(id, 'accepted')
      const order = orders.find(o => o.id === id)
      if (order) {
        const itemNames = order.items.map(i => `${i.qty} ${i.name}`).join(', ')
        speak(`${t('orderAcceptedFor')} ${itemNames} ${t('worth')} ₹${order.total}`, voiceLanguage)
      }
      toast.success('Order accepted!')
    } catch (err) {
      toast.error('Failed to accept order')
    }
  }

  const rejectOrder = async (id) => {
    try {
      updateOrderStatus(id, 'rejected')
      speak(`Order rejected.`, voiceLanguage)
      toast('Order rejected', { icon: '❌' })
    } catch (err) {
    }
  }

  const completeOrder = async (id) => {
    try {
      updateOrderStatus(id, 'completed')
      speak(`Order marked as ready.`, voiceLanguage)
      toast.success('Marked as ready!')
    } catch (err) {}
  }

  const handleManualOrder = async (items) => {
    const total = items.reduce((sum, item) => sum + (item.price || 0) * (item.qty || 1), 0)
    try {
      const existingOrders = JSON.parse(localStorage.getItem('kinzap_orders')) || [];
      const newOrder = {
        id: Date.now().toString(),
        customerId: 'walk-in',
        customerName: 'Walk-in Customer',
        vendorId: user.id,
        vendorName: vendorData?.restaurantName || 'Vendor',
        items,
        total,
        status: 'accepted',
        paymentMethod: 'Cash',
        createdAt: new Date().toISOString()
      };
      existingOrders.push(newOrder);
      localStorage.setItem('kinzap_orders', JSON.stringify(existingOrders));
      useStore.getState().setOrders(existingOrders);

      speak(`Walk in order added.`, voiceLanguage)
    } catch (err) {
      console.error("Failed walk-in order", err)
    }
  }

  // ── Menu Management ──
  const toggleAvailability = (id) => {
    setMenu(prev => prev.map(item =>
      item.id === id ? { ...item, available: !item.available } : item
    ))
    const item = menu.find(m => m.id === id)
    if (item) {
      const newState = !item.available
      speak(`${item.name} is now ${newState ? 'available' : 'unavailable'}.`, voiceLanguage)
      toast(newState ? `${item.name} is now available` : `${item.name} marked unavailable`, {
        icon: newState ? '✅' : '🚫'
      })
    }
  }

  const removeItem = (id) => {
    const item = menu.find(m => m.id === id)
    setMenu(prev => prev.filter(m => m.id !== id))
    if (item) {
      toast(`${item.name} removed from menu`, { icon: '🗑️' })
    }
  }

  const addNewItem = () => {
    const name = newDishName.trim()
    const price = parseInt(newDishPrice)
    if (!name) { toast.error('Please enter a dish name'); return }
    if (!price || price <= 0) { toast.error('Please enter a valid price'); return }

    const newItem = {
      id: `m${Date.now()}`,
      name,
      price,
      available: true
    }

    setMenu(prev => [...prev, newItem])
    speak(`Added ${name} for ₹${price}`, voiceLanguage)
    toast.success(`${name} added to menu!`)
    setNewDishName('')
    setNewDishPrice('')
  }

  // ── Voice Input for dish name ──
  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser')
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition

    recognition.lang = voiceLanguage
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => setIsListening(true)
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setNewDishName(transcript)
      toast.success(`Heard: "${transcript}"`)
    }

    recognition.onerror = () => {
      setIsListening(false)
      toast.error('Voice input failed. Try again.')
    }

    recognition.onend = () => setIsListening(false)

    recognition.start()
  }

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsListening(false)
  }

  // Stats
  const activeOrders = orders.filter(o => o.status !== 'completed' && o.status !== 'rejected')
  const todayEarnings = orders
    .filter(o => o.status === 'completed' || o.status === 'accepted')
    .reduce((sum, o) => sum + (o.total || 0), 0)
  const availableItems = menu.filter(m => m.available).length

  if (loading) {
    return (
      <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin text-gradient" size={48} />
      </div>
    )
  }

  return (
    <div className="container fade-in" style={{ padding: '2rem 1rem' }}>
      
      {/* ─── Header ─── */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.5rem)', fontWeight: 800, margin: '0 0 0.25rem' }}>
              {vendorData?.restaurantName || 'Vendor'} <span className="text-gradient">{t('vendorDashboard')}</span>
            </h1>
            <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', fontSize: '0.9rem' }}>
              <span>{vendorData?.category || t('streetFoodLabel')}</span>
              <span>•</span>
              <span>{availableItems}/{menu.length} {t('itemsAvailable')}</span>

              {/* Language Selector */}
              <div style={{ display: 'flex', gap: '0.25rem', background: 'rgba(255,255,255,0.05)', padding: '0.2rem', borderRadius: '0.4rem', alignItems: 'center' }}>
                <Volume2 size={14} color="var(--accent)" style={{ marginLeft: '0.25rem' }} />
                {[{code: 'en-US', label: 'EN'}, {code: 'hi-IN', label: 'HI'}, {code: 'kn-IN', label: 'KN'}].map(lang => (
                  <button 
                    key={lang.code}
                    onClick={() => setVoiceLanguage(lang.code)}
                    style={{
                      background: voiceLanguage === lang.code ? 'var(--accent)' : 'transparent',
                      color: voiceLanguage === lang.code ? 'white' : 'var(--text-muted)',
                      border: 'none', borderRadius: '0.25rem', padding: '0.2rem 0.5rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600
                    }}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          {/* Status Toggle & Earnings */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="glass-panel" style={{ padding: '0.6rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <DollarSign color="var(--success)" size={18} />
              <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>₹{todayEarnings}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{t('today')}</span>
            </div>
            
            <button 
              onClick={() => {
                setIsAvailable(!isAvailable)
                speak(isAvailable ? 'You are now offline.' : 'You are now accepting orders.', voiceLanguage)
              }}
              className="glass-panel"
              style={{ 
                background: isAvailable ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                borderColor: isAvailable ? 'var(--success)' : 'var(--danger)',
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.6rem 1.25rem',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.9rem'
              }}
            >
              <Store size={18} color={isAvailable ? 'var(--success)' : 'var(--danger)'} />
              {isAvailable ? t('acceptingOrders') : t('offline')}
            </button>
          </div>
        </div>
      </div>

      {/* ─── Stats Row ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800 }} className="text-gradient">{activeOrders.length}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('activeOrders')}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)' }}>{menu.length}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('menuItems')}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--secondary)' }}>₹{todayEarnings}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('earnings')}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800 }}>{orders.filter(o => o.status === 'completed').length}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('completed')}</div>
        </div>
      </div>

      {/* ─── Split Layout ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem', alignItems: 'start' }}>

        {/* ═══ LEFT: Menu Management ═══ */}
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <UtensilsCrossed size={20} /> {t('menuManagement')}
          </h2>

          {/* Add New Item Form */}
          <div className="glass-panel" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--secondary)' }}>
              {t('addNewDish')}
            </h3>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              {/* Dish Name */}
              <div style={{ flex: '2 1 180px' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('dishName')}</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder={t('dishNamePlaceholder')}
                    value={newDishName}
                    onChange={(e) => setNewDishName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addNewItem()}
                    style={{
                      width: '100%',
                      padding: '0.7rem 2.75rem 0.7rem 0.75rem',
                      borderRadius: '0.6rem',
                      background: 'rgba(15, 23, 42, 0.6)',
                      border: isListening ? '1px solid var(--accent)' : '1px solid var(--glass-border)',
                      color: 'white',
                      fontSize: '0.95rem'
                    }}
                  />
                  {/* Mic button inside input */}
                  <button
                    onClick={isListening ? stopVoiceInput : startVoiceInput}
                    style={{
                      position: 'absolute',
                      right: '0.5rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: isListening ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '32px',
                      height: '32px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'white',
                      transition: 'all 0.2s',
                      animation: isListening ? 'pulseGlow 1.5s infinite' : 'none'
                    }}
                  >
                    {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                  </button>
                </div>
              </div>

              {/* Price */}
              <div style={{ flex: '1 1 100px' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('price')} (₹)</label>
                <input
                  type="number"
                  min="1"
                  placeholder="50"
                  value={newDishPrice}
                  onChange={(e) => setNewDishPrice(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addNewItem()}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.75rem',
                    borderRadius: '0.6rem',
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid var(--glass-border)',
                    color: 'white',
                    fontSize: '0.95rem'
                  }}
                />
              </div>

              {/* Add Button */}
              <button
                onClick={addNewItem}
                className="btn-primary"
                style={{
                  padding: '0.7rem 1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  borderRadius: '0.6rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  flexShrink: 0
                }}
              >
                <Plus size={18} /> {t('addItem')}
              </button>
            </div>
            {isListening && (
              <div style={{
                marginTop: '0.75rem',
                color: 'var(--accent)',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                animation: 'fadeIn 0.3s ease'
              }}>
                <span className="pulse-glow" style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'inline-block'
                }} />
                {t('listeningSpeak')}
              </div>
            )}
          </div>

          {/* Menu Items List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {menu.map(item => (
              <div
                key={item.id}
                className="glass-panel"
                style={{
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  opacity: item.available ? 1 : 0.55,
                  transition: 'all 0.3s ease',
                  borderLeft: `4px solid ${item.available ? 'var(--success)' : 'var(--danger)'}`
                }}
              >
                {/* Item info */}
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                    {item.name}
                  </h4>
                  <span style={{ color: 'var(--secondary)', fontWeight: 800, fontSize: '1rem' }}>
                    ₹{item.price}
                  </span>
                </div>

                {/* Availability Toggle */}
                <button
                  onClick={() => toggleAvailability(item.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.4rem 0.75rem',
                    borderRadius: '2rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: item.available ? 'var(--success)' : 'var(--danger)',
                    background: item.available ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    transition: 'all 0.2s'
                  }}
                >
                  {item.available ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  {item.available ? t('available') : t('unavailable')}
                </button>

                {/* Delete */}
                <button
                  onClick={() => removeItem(item.id)}
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--danger)',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            {menu.length === 0 && (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                <UtensilsCrossed size={40} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                <p>{t('noMenuItems')}</p>
              </div>
            )}
          </div>

          {/* Voice Bot for walk-in orders */}
          <div style={{ marginTop: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
              {t('voiceWalkIn')}
            </h3>
            <VoiceBot vendorMenu={menu} onOrderConfirmed={handleManualOrder} />
          </div>
        </div>

        {/* ═══ RIGHT: Live Order Queue ═══ */}
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={20} /> {t('liveOrdersTitle')}
            {activeOrders.length > 0 && (
              <span style={{
                background: 'var(--accent)',
                color: 'white',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.15rem 0.5rem',
                borderRadius: '2rem',
                marginLeft: '0.25rem'
              }}>
                {activeOrders.length}
              </span>
            )}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {activeOrders.map(order => (
              <div
                key={order.id}
                className="glass-panel"
                style={{
                  borderLeft: `4px solid ${
                    order.status === 'placed' || order.status === 'pending'
                      ? 'var(--accent)'
                      : 'var(--success)'
                  }`,
                  animation: order.status === 'placed' ? 'fadeIn 0.4s ease' : 'none'
                }}
              >
                {/* Order header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {t('order')} #{order.id.slice(-4).toUpperCase()}
                      {order.status === 'placed' && (
                        <span className="pulse-badge" style={{
                          background: 'var(--danger)',
                          color: 'white',
                          fontSize: '0.65rem',
                          padding: '0.1rem 0.4rem',
                          borderRadius: '1rem',
                          fontWeight: 'bold',
                          animation: 'pulse 2s infinite'
                        }}>{t('newBadge')}</span>
                      )}
                    </h4>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {order.customerName || 'Customer'}
                      {order.customerContact ? ` (${order.customerContact})` : ''}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <Clock size={13} />
                    {order.createdAt?.toDate
                      ? order.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'Just now'}
                  </div>
                </div>

                {/* Items */}
                <div style={{
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: '0.5rem',
                  padding: '0.75rem',
                  marginBottom: '0.75rem'
                }}>
                  {order.items.map((item, i) => (
                    <div key={i} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '0.25rem 0',
                      fontSize: '0.9rem',
                      borderBottom: i < order.items.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none'
                    }}>
                      <span>{item.qty}x {item.name}</span>
                      <span style={{ color: 'var(--text-muted)' }}>₹{item.total || item.price * item.qty}</span>
                    </div>
                  ))}
                </div>

                {/* Payment method */}
                {order.paymentMethod && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                    💳 {order.paymentMethod}
                  </div>
                )}

                {/* Footer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '0.75rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.15rem' }} className="text-gradient">₹{order.total}</span>
                  
                  {order.status === 'placed' || order.status === 'pending' ? (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => acceptOrder(order.id)}
                        className="btn-primary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <CheckCircle2 size={16} /> {t('acceptOrder')}
                      </button>
                      <button
                        onClick={() => rejectOrder(order.id)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.2)',
                          color: 'var(--danger)',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '9999px',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <XCircle size={16} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => completeOrder(order.id)}
                      style={{
                        background: 'rgba(34, 197, 94, 0.2)',
                        color: 'var(--success)',
                        padding: '0.5rem 1rem',
                        borderRadius: '9999px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        border: '1px solid rgba(34, 197, 94, 0.4)',
                        cursor: 'pointer',
                        fontWeight: 600,
                        fontSize: '0.85rem'
                      }}
                    >
                      <CheckCircle2 size={16} /> {t('markReady')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {activeOrders.length === 0 && (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <CheckCircle2 size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
              <h3 style={{ marginBottom: '0.5rem', color: 'var(--text-main)' }}>{t('allCaughtUp')}</h3>
              <p>{t('noActiveOrders')}</p>
            </div>
          )}

          {/* Completed / Rejected Orders (collapsed) */}
          {orders.filter(o => o.status === 'completed' || o.status === 'rejected').length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                {t('pastOrders')} ({orders.filter(o => o.status === 'completed' || o.status === 'rejected').length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {orders.filter(o => o.status === 'completed' || o.status === 'rejected').slice(0, 5).map(order => (
                  <div key={order.id} style={{
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '0.75rem',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    opacity: 0.6
                  }}>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>#{order.id.slice(-4).toUpperCase()}</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: '0.75rem' }}>
                        {order.items.map(i => i.name).join(', ')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontWeight: 600 }}>₹{order.total}</span>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '2rem',
                        background: order.status === 'completed' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                        color: order.status === 'completed' ? 'var(--success)' : 'var(--danger)'
                      }}>
                        {order.status === 'completed' ? t('done') : t('rejected')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Vendor
