import React from 'react'

function Footer() {
  return (
    <footer style={{ 
      textAlign: 'center', 
      padding: '2rem', 
      color: 'var(--text-muted)',
      borderTop: '1px solid var(--glass-border)',
      marginTop: 'auto'
    }}>
      <p>&copy; {new Date().getFullYear()} KINZAP. Street Food. Simplified.</p>
    </footer>
  )
}

export default Footer
