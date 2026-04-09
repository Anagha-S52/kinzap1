import React, { useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import toast from 'react-hot-toast'
import { Loader2, Smartphone, ShieldCheck } from 'lucide-react'

function PaymentUpi() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [isPaying, setIsPaying] = useState(false)
  
  if (!state?.orderData) {
    return <Navigate to="/home" />
  }
  
  const { orderData } = state
  
  const handlePayNow = async () => {
    setIsPaying(true)
    try {
      // Simulate UPI 2-second delay
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Place Order in pseudo backend
      const existingOrders = JSON.parse(localStorage.getItem('kinzap_orders')) || [];
      // We assume orderData already has id and createdAt generated from Home.jsx payloadData
      // But verify just in case
      const finalOrder = {
        ...orderData,
        id: orderData.id || Date.now().toString(),
        createdAt: orderData.createdAt || new Date().toISOString()
      };
      existingOrders.push(finalOrder);
      localStorage.setItem('kinzap_orders', JSON.stringify(existingOrders));
      // Trigger global sync for local window too (import useStore is needed, but we can just let App.jsx interval pick it up, or if I import useStore I can force it)
      // Since it's a separate page, interval is fine (2s), but let's just trigger storage event or wait for the 2s interval
      // Actually we'll just navigate to order-success and the interval will pick it up
      
      // Push to Success
      navigate('/order-success', {
        state: { orderData: finalOrder }
      })
    } catch (err) {
      console.error(err)
      toast.error('Payment Simulation Failed')
      setIsPaying(false)
    }
  }

  return (
    <div className="container fade-in" style={{ padding: '2rem 1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', textAlign: 'center' }}>
        <div style={{ background: 'rgba(99, 102, 241, 0.1)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 1.5rem auto' }}>
          <Smartphone size={32} color="var(--primary)" />
        </div>
        
        <h2>UPI Payment</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Complete your payment to place the order.</p>
        
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '0.5rem', marginBottom: '2rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>Paying To</p>
          <h3 style={{ margin: '0.5rem 0' }}>{orderData.vendorName}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '0 0 1rem 0' }}>vendor@upi</p>
          
          <div style={{ borderTop: '1px dashed var(--glass-border)', paddingTop: '1rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 'bold' }}>₹{orderData.total}</span>
          </div>
        </div>
        
        <input 
          type="text" 
          placeholder="Enter UPI ID (Optional Demo)" 
          style={{ width: '100%', padding: '1rem', borderRadius: '0.5rem', border: '1px solid var(--glass-border)', background: 'rgba(0,0,0,0.2)', color: 'white', marginBottom: '2rem', textAlign: 'center' }}
        />
        
        <button 
          onClick={handlePayNow} 
          className="btn-primary" 
          style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem' }}
          disabled={isPaying}
        >
          {isPaying ? <Loader2 className="animate-spin" /> : 'Pay Now'}
        </button>
        
        <button 
          onClick={() => navigate('/home')} 
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', marginTop: '1rem', cursor: 'pointer', outline: 'none' }}
          disabled={isPaying}
        >
          Cancel Payment
        </button>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem', color: 'var(--success)' }}>
          <ShieldCheck size={16} /> <span style={{ fontSize: '0.8rem' }}>100% Secure Transaction Simulator</span>
        </div>
      </div>
    </div>
  )
}

export default PaymentUpi
