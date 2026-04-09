import React, { useEffect } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import { CheckCircle2, ShoppingBag, Store, MapPin, ReceiptText } from 'lucide-react'
import { speak } from '../utils/voice'
import { useStore } from '../store/useStore'

function OrderSuccess() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { voiceLanguage } = useStore()
  
  const orderData = state?.orderData
  
  useEffect(() => {
    if (orderData) {
      speak(`Your order has been placed with ${orderData.vendorName}. Total amount is ${orderData.total} rupees. Payment method is ${orderData.paymentMethod}.`, voiceLanguage)
    }
  }, [orderData, voiceLanguage])
  
  if (!orderData) {
    return <Navigate to="/home" />
  }

  return (
    <div className="container fade-in" style={{ padding: '2rem 1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', borderTop: '4px solid var(--success)', position: 'relative', overflow: 'hidden' }}>
        
        {/* Success Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <CheckCircle2 size={64} color="var(--success)" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Order Successful!</h2>
          <p style={{ color: 'var(--text-muted)' }}>ID: #{orderData.id.slice(-4).toUpperCase()}</p>
        </div>

        {/* Vendor Details */}
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '0.5rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ background: 'rgba(34, 197, 94, 0.1)', padding: '1rem', borderRadius: '50%' }}>
            <Store size={24} color="var(--success)" />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Preparing at</p>
            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{orderData.vendorName}</h3>
          </div>
        </div>

        {/* Order Summary */}
        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <ShoppingBag size={18} /> Items Ordered
        </h4>
        
        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.5rem 0' }}>
          {orderData.items.map((item, i) => (
            <li key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <span>{item.qty}x {item.name}</span>
              <span>₹{item.total}</span>
            </li>
          ))}
        </ul>

        {/* Total & Payment */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '0.5rem', marginBottom: '2rem' }}>
          <div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>Payment: {orderData.paymentMethod}</p>
            {orderData.paymentMethod === 'Cash' && <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--accent)' }}>Please pay on delivery</p>}
          </div>
          <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>₹{orderData.total}</span>
        </div>

        <button 
          onClick={() => navigate('/home')} 
          className="btn-primary" 
          style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
        >
          Track Live Orders <MapPin size={18} />
        </button>
      </div>
    </div>
  )
}

export default OrderSuccess
