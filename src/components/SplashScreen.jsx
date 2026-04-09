import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import logoImg from '../assets/logo.jpeg'

function SplashScreen({ onComplete }) {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    // Reveal the main app underneath by fading out at 2.5s
    const sequenceTimer = setTimeout(() => {
      setIsVisible(false)
    }, 2500)

    // Complete cleanup after fade-out transition duration (0.5s)
    const unmountTimer = setTimeout(() => {
      onComplete()
    }, 3000)

    return () => {
      clearTimeout(sequenceTimer)
      clearTimeout(unmountTimer)
    }
  }, [onComplete])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'var(--bg-main)', // Maintains brand theme
            zIndex: 99999,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none'
          }}
        >
          <motion.img
            src={logoImg}
            alt="KINZAP Splash"
            initial={{ scale: 2.5, filter: "blur(10px) brightness(0.3)", boxShadow: "0px 0px 0px rgba(239, 68, 68, 0)" }}
            animate={{
              scale: [2.5, 1, 1.05, 1.05, 1.05],
              filter: [
                "blur(10px) brightness(0.3)",
                "blur(0px) brightness(1)",
                "blur(0px) brightness(1)",
                "blur(0px) brightness(1)",
                "blur(0px) brightness(1)"
              ],
              boxShadow: [
                "0px 0px 0px rgba(239, 68, 68, 0)", // No glow
                "0px 0px 0px rgba(249, 115, 22, 0)", // No glow
                "0px 0px 40px rgba(249, 115, 22, 0.4)", // Soft Orange ignition build
                "0px 0px 70px rgba(239, 68, 68, 0.7)",  // Red hot fire pulse max
                "0px 0px 50px rgba(249, 115, 22, 0.5)"  // Settle back to warm orange pulse
              ]
            }}
            transition={{
              duration: 2.5,
              times: [0, 0.4, 0.6, 0.8, 1], // Exactly maps to animation milestones
              ease: "easeInOut"
            }}
            style={{
              width: '180px',
              height: '180px',
              objectFit: 'contain',
              borderRadius: '28px',
              background: 'white', // ensure logo handles transparency correctly
              padding: '8px'
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default SplashScreen
