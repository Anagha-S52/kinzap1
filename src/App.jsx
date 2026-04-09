import React, { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { motion } from 'framer-motion'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { Toaster } from 'react-hot-toast'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Vendor from './pages/Vendor'
import VendorSetup from './pages/VendorSetup'
import Rider from './pages/Rider'
import PaymentUpi from './pages/PaymentUpi'
import OrderSuccess from './pages/OrderSuccess'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import SplashScreen from './components/SplashScreen'
import { auth, db } from './firebase/config'
import { useStore } from './store/useStore'

function App() {
  const { setUser, setAuthLoading, theme } = useStore()
  const hasSignedOut = useRef(false)
  const [showSplash, setShowSplash] = useState(true)

  // Sync theme to document body
  useEffect(() => {
    document.body.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    // 1. Load simulated Auth from localStorage
    try {
      const storedUser = localStorage.getItem('kinzap_current_user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
    setAuthLoading(false);

    // 2. Poll pseudo-backend Orders periodically and across tabs
    const syncOrders = () => {
      try {
        const ordersRaw = localStorage.getItem('kinzap_orders');
        const storedOrders = ordersRaw ? JSON.parse(ordersRaw) : [];
        const currentOrdersStr = JSON.stringify(useStore.getState().orders);
        if (currentOrdersStr !== JSON.stringify(storedOrders)) {
          useStore.getState().setOrders(storedOrders);
        }
      } catch (err) {}
    };

    syncOrders();
    const intervalId = setInterval(syncOrders, 2000);
    
    const onStorage = (e) => {
      if (e.key === 'kinzap_orders') syncOrders();
    };
    window.addEventListener('storage', onStorage);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('storage', onStorage);
    };
  }, [setUser, setAuthLoading])

  return (
    <BrowserRouter>
      {showSplash ? (
        <SplashScreen onComplete={() => setShowSplash(false)} />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        >
          <Toaster position="top-right" toastOptions={{
            style: {
              background: 'var(--bg-panel)',
              color: 'var(--text-main)',
              border: '1px solid var(--glass-border)',
              zIndex: 999999
            }
          }}/>
          <div className="app-container">
            <Navbar />
            <main style={{ minHeight: 'calc(100vh - 140px)', paddingBottom: '2rem' }}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/home" element={<Home />} />
                <Route path="/vendor" element={<Vendor />} />
                <Route path="/vendor-setup" element={<VendorSetup />} />
                <Route path="/rider" element={<Rider />} />
                <Route path="/payment-upi" element={<PaymentUpi />} />
                <Route path="/order-success" element={<OrderSuccess />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </motion.div>
      )}
    </BrowserRouter>
  )
}

export default App
