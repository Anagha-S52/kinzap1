import { create } from 'zustand'

export const useStore = create((set) => ({
  user: null, // null | { id, name, role: 'customer' | 'vendor' | 'rider' }
  authLoading: true, // true until onAuthStateChanged first fires
  theme: 'dark',
  uiLang: 'en', // 'en' | 'kn' — controls UI text (separate from voiceLanguage for TTS)
  cart: [],
  orders: [],
  vendors: [
    {
      id: 'v1',
      name: 'Raju Chaat Corner',
      city: 'Delhi',
      location: [28.6139, 77.2090],
      rating: 4.8,
      reviews: 342,
      deliveryTime: '15-20 min',
      heroImage: '/images/chaat-hero.png',
      tags: ['Snacks', 'Spicy', 'Chaat'],
      menu: [
        { id: 'm1', name: 'Samosa', price: 15, available: true, image: '/images/samosa.png' },
        { id: 'm2', name: 'Aloo Tikki', price: 30, available: true, image: '/images/chaat-hero.png' },
        { id: 'm3', name: 'Chai', price: 10, available: true, image: '/images/chai.png' },
        { id: 'm6', name: 'Pani Puri', price: 25, available: true, image: '/images/pani-puri.png' }
      ]
    },
    {
      id: 'v2',
      name: 'Mumbai Vada Pav Station',
      city: 'Mumbai',
      location: [19.0760, 72.8777],
      rating: 4.9,
      reviews: 518,
      deliveryTime: '10-15 min',
      heroImage: '/images/vada-pav-hero.png',
      tags: ['Fast Food', 'Hot', 'Street Style'],
      menu: [
        { id: 'm4', name: 'Vada Pav', price: 20, available: true, image: '/images/vada-pav-hero.png' },
        { id: 'm5', name: 'Misal Pav', price: 50, available: true, image: '/images/pune-misal-hero.png' },
        { id: 'm7', name: 'Pav Bhaji', price: 60, available: true, image: '/images/pav-bhaji.png' }
      ]
    },
    {
      id: 'v3',
      name: 'South Express Dosa Hub',
      city: 'Bangalore',
      location: [12.9716, 77.5946],
      rating: 4.7,
      reviews: 276,
      deliveryTime: '20-25 min',
      heroImage: '/images/dosa-hero.png',
      tags: ['South Indian', 'Healthy', 'Crispy'],
      menu: [
        { id: 'm8', name: 'Masala Dosa', price: 45, available: true, image: '/images/dosa-hero.png' },
        { id: 'm9', name: 'Idli Sambar', price: 30, available: true, image: '/images/idli.png' },
        { id: 'm10', name: 'Filter Coffee', price: 20, available: true, image: '/images/chai.png' }
      ]
    },
    {
      id: 'v4',
      name: 'Hyderabadi Biryani House',
      city: 'Hyderabad',
      location: [17.3850, 78.4867],
      rating: 4.6,
      reviews: 891,
      deliveryTime: '25-35 min',
      heroImage: '/images/biryani-hero.png',
      tags: ['Biryani', 'Rice', 'Non-Veg'],
      menu: [
        { id: 'm11', name: 'Chicken Biryani', price: 150, available: true, image: '/images/biryani-hero.png' },
        { id: 'm12', name: 'Veg Biryani', price: 120, available: true, image: '/images/biryani-hero.png' },
        { id: 'm13', name: 'Raita', price: 25, available: true, image: '/images/chai.png' }
      ]
    },
    {
      id: 'v5',
      name: 'Kolkata Kathi Roll Junction',
      city: 'Kolkata',
      location: [22.5726, 88.3639],
      rating: 4.5,
      reviews: 412,
      deliveryTime: '15-25 min',
      heroImage: '/images/kolkata-rolls-hero.png',
      tags: ['Rolls', 'Egg', 'Quick Bites'],
      menu: [
        { id: 'm14', name: 'Egg Kathi Roll', price: 40, available: true, image: '/images/kathi-roll.png' },
        { id: 'm15', name: 'Paneer Roll', price: 50, available: true, image: '/images/kathi-roll.png' },
        { id: 'm16', name: 'Double Egg Roll', price: 55, available: true, image: '/images/kolkata-rolls-hero.png' }
      ]
    },
    {
      id: 'v6',
      name: 'Pune Misal House',
      city: 'Pune',
      location: [18.5204, 73.8567],
      rating: 4.8,
      reviews: 365,
      deliveryTime: '20-30 min',
      heroImage: '/images/pune-misal-hero.png',
      tags: ['Maharashtrian', 'Spicy', 'Authentic'],
      menu: [
        { id: 'm17', name: 'Puneri Misal', price: 55, available: true, image: '/images/pune-misal-hero.png' },
        { id: 'm18', name: 'Sabudana Vada', price: 25, available: true, image: '/images/samosa.png' },
        { id: 'm19', name: 'Poha', price: 20, available: true, image: '/images/pav-bhaji.png' }
      ]
    },
    {
      id: 'v7',
      name: 'Bangalore Bites Cafe',
      city: 'Bangalore',
      location: [12.9352, 77.6245],
      rating: 4.4,
      reviews: 198,
      deliveryTime: '15-20 min',
      heroImage: '/images/chaat-hero.png',
      tags: ['Snacks', 'Tea', 'Fusion'],
      menu: [
        { id: 'm20', name: 'Samosa', price: 18, available: true, image: '/images/samosa.png' },
        { id: 'm21', name: 'Masala Chai', price: 15, available: true, image: '/images/chai.png' },
        { id: 'm22', name: 'Pani Puri', price: 30, available: true, image: '/images/pani-puri.png' }
      ]
    },
    {
      id: 'v8',
      name: 'Delhi Parantha Wala',
      city: 'Delhi',
      location: [28.6562, 77.2321],
      rating: 4.7,
      reviews: 655,
      deliveryTime: '20-30 min',
      heroImage: '/images/pav-bhaji.png',
      tags: ['Paranthas', 'North Indian', 'Heavy'],
      menu: [
        { id: 'm23', name: 'Aloo Parantha', price: 35, available: true, image: '/images/pav-bhaji.png' },
        { id: 'm24', name: 'Paneer Parantha', price: 45, available: true, image: '/images/pav-bhaji.png' },
        { id: 'm25', name: 'Lassi', price: 25, available: true, image: '/images/chai.png' }
      ]
    }
  ],
  voiceLanguage: 'en-US',
  setUser: (user) => set({ user }),
  setAuthLoading: (loading) => set({ authLoading: loading }),
  setVoiceLanguage: (lang) => set({ voiceLanguage: lang }),
  toggleUiLang: () => set((state) => {
    const newLang = state.uiLang === 'en' ? 'kn' : 'en'
    return { uiLang: newLang, voiceLanguage: newLang === 'kn' ? 'kn-IN' : 'en-US' }
  }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
  addToCart: (item) => set((state) => {
    const existing = state.cart.find(c => c.id === item.id)
    if (existing) {
      return {
        cart: state.cart.map(c => 
          c.id === item.id ? { ...c, qty: c.qty + (item.qty || 1), total: (c.qty + (item.qty || 1)) * c.price, fromVoice: item.fromVoice || c.fromVoice } : c
        )
      }
    }
    return { cart: [...state.cart, { ...item, qty: item.qty || 1, total: (item.qty || 1) * item.price, fromVoice: item.fromVoice || false }] }
  }),
  updateCartQty: (itemId, delta) => set((state) => {
    return {
      cart: state.cart.map(c => {
        if (c.id === itemId) {
          const newQty = c.qty + delta;
          return { ...c, qty: newQty, total: newQty * c.price }
        }
        return c;
      }).filter(c => c.qty > 0)
    }
  }),
  clearCart: () => set({ cart: [] }),
  setOrders: (orders) => set({ orders }),
  addOrder: (order) => set((state) => ({ orders: [...state.orders, order] }))
}))
