import React, { useState, useEffect, useRef } from 'react'
import { useTranslation } from '../utils/useTranslation'
import { useStore } from '../store/useStore'
import { speak } from '../utils/voice'
import toast from 'react-hot-toast'
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { Navigation, Package, DollarSign, MapPin } from 'lucide-react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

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

function Rider() {
  const [isOnline, setIsOnline] = useState(true)
  const { t } = useTranslation()
  const { voiceLanguage, orders } = useStore() // Use global orders and voice language

  const [deliveries, setDeliveries] = useState([])
  const [activeDelivery, setActiveDelivery] = useState(null)
  
  const isInitialLoad = useRef(true)

  useEffect(() => {
    isInitialLoad.current = true;
    
    const myDeliveries = orders.filter(o => o.status === 'accepted');
    
    // Simplistic new incoming check
    const currentIncoming = myDeliveries.map(d => d.id);
    const prevIncoming = deliveries.map(d => d.id);
    
    if (!isInitialLoad.current) {
      currentIncoming.forEach(id => {
        if (!prevIncoming.includes(id)) {
          speak(t('newDeliveryAssigned'), voiceLanguage)
          toast.success(t('newDeliveryAssigned'), { icon: '🛵' })
        }
      })
    }
    isInitialLoad.current = false;

    const fetched = myDeliveries.map(data => ({
      id: data.id,
      vendor: data.vendorName || 'Unknown Vendor',
      dist: '2.5 km', // dummy distance
      drop: data.customerName || 'Customer',
      dropContact: data.customerContact,
      payout: Math.max(40, Math.floor((data.total || 100) * 0.2)),
      status: 'available',
      pickupCoords: data.pickupCoords || { lat: 19.0760 + (Math.random() * 0.05), lng: 72.8777 + (Math.random() * 0.05) },
      dropCoords: data.dropCoords || { lat: 19.0760 - (Math.random() * 0.05), lng: 72.8777 - (Math.random() * 0.05) },
      rawOrder: data
    }));

    setDeliveries(fetched);
  }, [t, voiceLanguage, orders]);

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

  const acceptDelivery = async (d) => {
    try {
      updateOrderStatus(d.id, 'out_for_delivery')
      setActiveDelivery(d)
    } catch (err) {
      console.error("Failed to accept delivery", err)
      alert("Error accepting delivery")
    }
  }

  const completeDelivery = async () => {
    try {
      updateOrderStatus(activeDelivery.id, 'delivered')
      alert(`${t('successfullyDelivered')} ₹${activeDelivery.payout}`)
      setActiveDelivery(null)
    } catch (err) {
      console.error("Failed to complete delivery", err)
      alert("Error completing delivery")
    }
  }

  const handleNavigate = () => {
    if (!activeDelivery) return
    const { pickupCoords, dropCoords } = activeDelivery
    window.open(
      `https://www.google.com/maps/dir/?api=1&origin=${pickupCoords.lat},${pickupCoords.lng}&destination=${dropCoords.lat},${dropCoords.lng}`,
      "_blank"
    )
  }

  return (
    <div className="container fade-in" style={{ padding: '2rem 1rem', maxWidth: '800px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '2rem' }}>{t('riderHub').split(' ')[0]} <span className="text-gradient">{t('riderHub').split(' ')[1] || ''}</span></h2>
          <p style={{ color: 'var(--text-muted)' }}>{t('riderSubtitle')}</p>
        </div>
        
        <button 
          onClick={() => setIsOnline(!isOnline)}
          className="btn-primary"
          style={{ 
            background: isOnline ? 'var(--success)' : 'var(--text-muted)',
            boxShadow: 'none'
          }}
        >
          {isOnline ? t('online') : t('goOnline')}
        </button>
      </div>

      {activeDelivery ? (
        <div className="glass-panel fade-in" style={{ border: '2px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ color: 'var(--accent)' }}>{t('activeRun')} {activeDelivery.id}</h3>
            <span style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>₹{activeDelivery.payout}</span>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <Package color="var(--text-muted)" />
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('pickup')}</p>
                <p style={{ fontWeight: 600 }}>{activeDelivery.vendor}</p>
              </div>
            </div>
            
            <div style={{ borderLeft: '2px dashed var(--glass-border)', margin: '0 0.75rem', height: '20px' }}></div>
            
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <MapPin color="var(--danger)" />
              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('dropOff')}</p>
                <p style={{ fontWeight: 600 }}>{activeDelivery.drop} {activeDelivery.dropContact && `(${activeDelivery.dropContact})`} ({activeDelivery.dist})</p>
              </div>
            </div>
          </div>

          {/* Embedded Map Visualizer */}
          <div style={{ height: '250px', borderRadius: '1rem', overflow: 'hidden', marginBottom: '1.5rem', border: '1px solid var(--glass-border)' }}>
            <MapContainer 
              bounds={[
                [activeDelivery.pickupCoords.lat, activeDelivery.pickupCoords.lng],
                [activeDelivery.dropCoords.lat, activeDelivery.dropCoords.lng]
              ]} 
              boundsOptions={{ padding: [30, 30] }}
              style={{ height: '100%', width: '100%' }}
              key={activeDelivery.id}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              <Marker position={[activeDelivery.pickupCoords.lat, activeDelivery.pickupCoords.lng]}>
                <Popup>Pickup: {activeDelivery.vendor}</Popup>
              </Marker>
              <Marker position={[activeDelivery.dropCoords.lat, activeDelivery.dropCoords.lng]}>
                <Popup>Drop: {activeDelivery.drop}</Popup>
              </Marker>
            </MapContainer>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button onClick={handleNavigate} className="btn-secondary" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.1)', color: '#60A5FA', borderColor: 'rgba(59, 130, 246, 0.3)' }}>
              <Navigation size={18} /> {t('navigateMaps')}
            </button>
            <button onClick={completeDelivery} className="btn-primary" style={{ flex: 1, background: 'var(--success)', boxShadow: '0 4px 14px rgba(34, 197, 94, 0.4)' }}>
              {t('markDelivered')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <h3 style={{ marginBottom: '1.5rem' }}>{t('availableDeliveries')}</h3>
          {isOnline ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {deliveries.map(d => (
                <div key={d.id} className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'transform 0.2s', cursor: 'pointer' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                  <div>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{t('pickup')}: {d.vendor}</h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{t('dropOff')}: {d.drop} {d.dropContact && `(${d.dropContact})`} ({d.dist})</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--success)', marginBottom: '0.5rem' }}>₹{d.payout}</p>
                    <button onClick={() => acceptDelivery(d)} className="btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>{t('acceptRun')}</button>
                  </div>
                </div>
              ))}
              {deliveries.length === 0 && (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>{t('noDeliveries')}</p>
              )}
            </div>
          ) : (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <p>{t('riderOffline')}</p>
            </div>
          )}
        </>
      )}

    </div>
  )
}

export default Rider
