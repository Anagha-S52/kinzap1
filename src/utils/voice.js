export const speak = (text, lang = 'en-US') => {
  if (!('speechSynthesis' in window)) return;
  
  // Cancel any currently playing speech to prevent overlap
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }

  // Optional: Play a very subtle notification "ping" before speaking
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(500, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.05); // soft volume
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.2);
  } catch (e) {
    // Silently continue if Web Audio API fails
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 1.0; 
  utterance.pitch = 1.0;

  // Small delay to let the ping play before speech natively triggers
  setTimeout(() => {
    window.speechSynthesis.speak(utterance);
  }, 100);
}
