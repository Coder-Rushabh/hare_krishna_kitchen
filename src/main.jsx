import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { CartProvider } from './order/CartContext.jsx'
import 'lenis/dist/lenis.css'
import './index.css'
import { startSmoothScroll } from './smoothScroll.js'

startSmoothScroll()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CartProvider>
      <App />
    </CartProvider>
  </React.StrictMode>
)
