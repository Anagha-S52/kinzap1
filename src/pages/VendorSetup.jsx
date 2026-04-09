import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Store, Mic, Loader2, CheckCircle2, ChevronRight, Volume2, XCircle } from 'lucide-react'
import { doc, setDoc } from 'firebase/firestore'
import toast from 'react-hot-toast'
import { db } from '../firebase/config'
import { useStore } from '../store/useStore'
import { speak } from '../utils/voice'

const DUMMY_MENU = [
  { name: 'Vada Pav', price: 20 },
  { name: 'Samosa', price: 15 },
  { name: 'Chai', price: 10 },
  { name: 'Aloo Tikki', price: 30 },
  { name: 'Pav Bhaji', price: 60 }
]

function VendorSetup() {
  const { user, setUser, voiceLanguage } = useStore()
  const navigate = useNavigate()
  
  const [restaurantName, setRestaurantName] = useState('')
  const [category, setCategory] = useState('Street Food')
  const [menu, setMenu] = useState([])
  
  const [isListening, setIsListening] = useState(false)
  const [dishName, setDishName] = useState('')
  const [dishPrice, setDishPrice] = useState('')
  const [saving, setSaving] = useState(false)

  // Protect route
  useEffect(() => {
    if (!user) navigate('/login')
    if (user && user.role !== 'vendor') navigate('/home')
  }, [user, navigate])

  const addDummyItem = (item) => {
    if (!menu.find(m => m.name === item.name)) {
      setMenu([...menu, { id: Math.random().toString(36).substring(2,8), name: item.name, price: item.price }])
      speak(`You added ${item.name} priced at ${item.price} rupees to your menu.`, voiceLanguage)
    }
  }

  const removeMenuItem = (id) => {
    setMenu(menu.filter(m => m.id !== id))
  }

  const updateMenuPrice = (id, newPrice) => {
    setMenu(menu.map(m => m.id === id ? { ...m, price: Number(newPrice) } : m))
  }

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Your browser doesn't support speech recognition.");
      return;
    }

    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = voiceLanguage === 'hi-IN' ? 'hi-IN' : (voiceLanguage === 'kn-IN' ? 'kn-IN' : 'en-US');

    recognition.onstart = () => setIsListening(true)
    
    recognition.onresult = (event) => {
      const current = event.resultIndex;
      const t = event.results[current][0].transcript;
      
      const words = t.toLowerCase().split(' ')
      let price = ''
      let nameWords = []

      words.forEach(w => {
        const parsed = parseInt(w)
        if (!isNaN(parsed) && parsed > 0) {
          price = parsed
        } else if (!['add', 'for', 'rupees', 'rs', 'bucks', 'price'].includes(w)) {
          nameWords.push(w)
        }
      })

      const name = nameWords.join(' ').replace(/(^\w|\s\w)/g, m => m.toUpperCase())
      
      if (name) setDishName(name)
      if (price) setDishPrice(price)
    }

    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)

    recognition.start()
  }

  const handleAddManualItem = () => {
    if (!dishName.trim()) {
      toast.error('Please enter a dish name')
      return
    }

    const priceNum = Number(dishPrice)
    if (!dishPrice || isNaN(priceNum) || priceNum <= 0) {
      toast.error('Please enter a valid price')
      return
    }

    setMenu([...menu, { id: Math.random().toString(36).substring(2,8), name: dishName, price: priceNum }])
    speak(`You added ${dishName} for ${priceNum} rupees.`, voiceLanguage)
    setDishName('')
    setDishPrice('')
  }

  const handleFinishSetup = async () => {
    if (!restaurantName.trim()) {
      toast.error('Please enter a restaurant name')
      return
    }

    setSaving(true)
    try {
      await setDoc(doc(db, 'vendors', user.id), {
        vendorName: user.name,
        restaurantName,
        category,
        menu,
        isAvailable: true,
        createdAt: new Date().toISOString()
      })
      
      toast.success('Shop setup complete!')
      speak(`Welcome ${user.name}. Your shop ${restaurantName} is now live.`, voiceLanguage)
      setUser({ ...user, isSetupComplete: true })
      navigate('/vendor')
    } catch (err) {
      console.error(err)
      toast.error('Failed to save shop details')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container fade-in" style={{ padding: '2rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <Store size={48} className="text-gradient" style={{ margin: '0 auto 1rem auto' }} />
        <h2 style={{ fontSize: '2.5rem', fontWeight: 800 }}>Set Up Your Shop</h2>
        <p style={{ color: 'var(--text-muted)' }}>Let's get your menu online so customers can start ordering.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--accent)' }}>1.</span> Shop Details
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) minmax(200px, 1fr)', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Shop Name</label>
            <input 
              type="text" 
              placeholder="e.g. Raju Vada Pav Center"
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Category</label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: 'rgba(15, 23, 42, 0.4)', color: 'white', border: '1px solid var(--glass-border)' }}
            >
              <option>Street Food</option>
              <option>Snacks</option>
              <option>Beverages</option>
              <option>Desserts</option>
            </select>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--accent)' }}>2.</span> Build Your Menu
        </h3>

        {/* Dummy Quick Add */}
        <div style={{ marginBottom: '2rem' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem', fontSize: '0.9rem' }}>Quick Add Popular Items:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {DUMMY_MENU.map((item, i) => (
              <button 
                key={i}
                onClick={() => addDummyItem(item)}
                style={{
                  padding: '0.5rem 1rem',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '999px',
                  background: 'rgba(255,255,255,0.05)',
                  color: 'white',
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  cursor: 'pointer', transition: 'all 0.2s'
                }}
                className="hover-opacity"
              >
                {item.name} <span style={{ color: 'var(--success)' }}>₹{item.price}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Voice/Text Structured Add */}
        <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '0.5rem', marginBottom: '2rem', border: '1px solid var(--glass-border)' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem', fontSize: '0.9rem' }}>Add Custom Items Details:</p>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'stretch', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', flex: 2, minWidth: '200px', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.5rem', border: '1px solid var(--glass-border)', padding: '0 0.75rem' }}>
              <span style={{ fontSize: '1.2rem' }}>🍜</span>
              <input 
                type="text" 
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="Enter dish name (e.g., Veg Maggie)"
                style={{ width: '100%', background: 'transparent', border: 'none', color: 'white', padding: '0.75rem 0.5rem', outline: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: '120px', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.5rem', border: '1px solid var(--glass-border)', padding: '0 0.75rem' }}>
              <span style={{ fontSize: '1.2rem', color: 'var(--success)' }}>₹</span>
              <input 
                type="number" 
                value={dishPrice}
                onChange={(e) => setDishPrice(e.target.value)}
                placeholder="Price"
                style={{ width: '100%', background: 'transparent', border: 'none', color: 'white', padding: '0.75rem 0.5rem', outline: 'none' }}
              />
            </div>

            <button 
              onClick={startListening}
              className={`btn-primary ${isListening ? 'pulse-glow' : ''}`}
              style={{ width: '45px', height: '45px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 0, background: isListening ? 'var(--danger)' : 'var(--primary)', border: 'none', cursor: 'pointer' }}
              title="Add via Voice"
            >
              <Mic size={20} />
            </button>
            <button onClick={handleAddManualItem} className="btn-secondary" style={{ height: '45px', padding: '0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', border: 'none' }}>
              ➕ Add to Menu
            </button>
          </div>
        </div>

        {/* Menu Display */}
        {menu.length > 0 && (
          <div>
            <h4 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>Your Current Menu</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {menu.map((m) => (
                <li key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 600, flex: 1 }}>{m.name}</span>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.3)', borderRadius: '0.25rem', padding: '0 0.5rem' }}>
                      <span style={{ color: 'var(--success)' }}>₹</span>
                      <input 
                        type="number" 
                        value={m.price}
                        onChange={(e) => updateMenuPrice(m.id, e.target.value)}
                        style={{ width: '60px', background: 'transparent', border: 'none', color: 'white', padding: '0.5rem 0.25rem' }}
                      />
                    </div>
                    <button onClick={() => removeMenuItem(m.id)} style={{ color: 'var(--danger)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.25rem' }}>
                      <XCircle size={20} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button 
          onClick={handleFinishSetup} 
          disabled={saving || menu.length === 0}
          className="btn-primary" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem 2rem', fontSize: '1.1rem', opacity: (saving || menu.length === 0) ? 0.5 : 1 }}
        >
          {saving ? <Loader2 className="animate-spin" /> : <><CheckCircle2 /> Finish Setup</>}
        </button>
      </div>

    </div>
  )
}

export default VendorSetup
