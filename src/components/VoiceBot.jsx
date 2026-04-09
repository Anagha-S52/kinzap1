import React, { useState, useEffect } from 'react'
import { Mic, Loader2, CheckCircle2, XCircle, Volume2 } from 'lucide-react'
import { speak } from '../utils/voice'
import { useStore } from '../store/useStore'

function VoiceBot({ vendorMenu = [], onOrderConfirmed, directCartMode = false }) {
  const [isListening, setIsListening] = useState(false)
  const [inputText, setInputText] = useState('')
  const [statusText, setStatusText] = useState('Type or tap microphone to start')
  const { voiceLanguage } = useStore()

  const handleSpeakerClick = () => {
    if (!inputText.trim()) {
      setStatusText("No input detected. Please try again.")
      speak("No input detected. Please try again.", voiceLanguage)
      return
    }
    speak(`You entered: ${inputText}. Please confirm your order.`, voiceLanguage)
  }

  const processTextToItems = (text) => {
    const words = text.toLowerCase().split(' ');
    let matchedItems = [];
    
    if (vendorMenu.length === 0) {
      matchedItems.push({ id: Math.random().toString(), name: text, qty: 1, price: 0, total: 0 });
    } else {
      vendorMenu.forEach(menuItem => {
        const lowerName = menuItem.name.toLowerCase();
        if (text.toLowerCase().includes(lowerName) || text.toLowerCase().includes(lowerName + 's')) {
          let qty = 1;
          const nameIdx = words.findIndex(w => w.includes(lowerName.split(' ')[0]));
          if (nameIdx > 0) {
            const possibleNum = parseInt(words[nameIdx - 1]);
            if (!isNaN(possibleNum)) qty = possibleNum;
          }
          matchedItems.push({
            id: menuItem.id,
            name: menuItem.name,
            qty,
            price: menuItem.price,
            total: qty * menuItem.price,
            fromVoice: true
          });
        }
      });
    }
    return matchedItems;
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

    recognition.onstart = () => {
      setIsListening(true)
      setStatusText('Listening...')
    }

    recognition.onresult = (event) => {
      const current = event.resultIndex;
      const t = event.results[current][0].transcript;
      const newText = inputText ? `${inputText} ${t}` : t;
      setInputText(newText);
      setStatusText('Processing...');
      
      setTimeout(() => {
        if (directCartMode) {
          const matched = processTextToItems(newText);
          if (matched.length > 0) {
            if (onOrderConfirmed) onOrderConfirmed(matched);
            const summary = matched.map(m => `${m.qty} ${m.name}`).join(' and ');
            const gtotal = matched.reduce((sum, item) => sum + item.total, 0);
            speak(`You added ${summary}. Total is ${gtotal} rupees.`, voiceLanguage);
            handleClear();
          } else {
            setStatusText('Item not found in menu. Please try again.');
            speak('Item not found in menu. Please try again.', voiceLanguage);
            setTimeout(handleClear, 2000);
          }
        } else {
          setStatusText('Ready to confirm')
          speak(`You said: ${newText}. Please confirm.`, voiceLanguage)
        }
      }, 800)
    }

    recognition.onerror = (event) => {
      setIsListening(false)
      setStatusText('Error reading voice. Please try again.')
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.start()
  }

  const handleConfirm = () => {
    if (!inputText.trim()) {
      setStatusText('No input detected. Please try again.')
      speak('No input detected.', voiceLanguage)
      return
    }

    const matchedItems = processTextToItems(inputText);

    if (onOrderConfirmed) {
      onOrderConfirmed(matchedItems.length > 0 ? matchedItems : [{ name: inputText, qty: 1, price: 0, total: 0 }])
    }
    
    handleClear()
    setStatusText('Order Confirmed and Saved!');
    
    const summary = matchedItems.length > 0 ? matchedItems.map(m => `${m.qty} ${m.name}`).join(' and ') : inputText;
    speak(`Order confirmed. Preparing ${summary}.`, voiceLanguage)
  }

  const handleClear = () => {
    setInputText('');
    setStatusText('Type or tap microphone to start');
  }

  return (
    <div className="glass-panel" style={{
      padding: '1.5rem',
      marginBottom: '2rem'
    }}>
      <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Mic className="text-gradient" size={24} /> 
        Assistive Order Entry
      </h3>
      
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', width: '100%', alignItems: 'center', flexWrap: 'wrap' }}>
        <input 
          type="text" 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type your order (e.g., 2 vada pav)"
          style={{ flex: 1, minWidth: '250px', padding: '1rem', borderRadius: '0.5rem', background: 'rgba(15, 23, 42, 0.4)', color: 'white', border: '1px solid var(--glass-border)', fontSize: '1rem' }}
        />
        <button 
          onClick={startListening}
          className={`btn-primary ${isListening ? 'pulse-glow' : ''}`}
          style={{ 
            width: '50px', height: '50px', borderRadius: '50%', 
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            background: isListening ? 'var(--danger)' : 'var(--primary)',
            padding: 0
          }}
          title="Start Voice Input"
        >
          {isListening ? <Loader2 className="animate-spin" size={24} /> : <Mic size={24} />}
        </button>
        <button 
          onClick={handleSpeakerClick}
          className="btn-secondary"
          style={{ 
            width: '50px', height: '50px', borderRadius: '50%', 
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            padding: 0
          }}
          title="Read Aloud"
        >
          🔊
        </button>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <p style={{ fontWeight: 600, color: 'var(--accent)' }}>{statusText}</p>
      </div>

      {/* Confirmation Section */}
      {inputText.trim().length > 0 && (
        <div className="fade-in" style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '0.5rem', marginBottom: '1rem', textAlign: 'center', border: '1px solid var(--glass-border)' }}>
          <h4 style={{ color: 'var(--text-muted)', marginBottom: '0.75rem', fontWeight: 500, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Detected Order:
          </h4>
          <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'white', margin: 0 }}>
            "{inputText}"
          </p>
        </div>
      )}

      {/* Control Actions */}
      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <button onClick={handleConfirm} style={{ flex: 1, padding: '0.75rem', background: 'var(--success)', color: 'white', border: 'none', borderRadius: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', transition: 'background 0.2s', className: 'hover-opacity' }}>
          <CheckCircle2 size={20} /> Confirm Order
        </button>
        <button onClick={handleClear} style={{ flex: 1, padding: '0.75rem', background: 'var(--danger)', color: 'white', border: 'none', borderRadius: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', transition: 'background 0.2s', className: 'hover-opacity' }}>
          <XCircle size={20} /> Clear / Retry
        </button>
      </div>
    </div>
  )
}

export default VoiceBot
