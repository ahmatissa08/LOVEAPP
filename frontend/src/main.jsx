import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import AppPage from './pages/AppPage'
import './index.css'

function Guard({ children, pub }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div style={{ height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#0c0c0e' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:40, marginBottom:12 }}>💕</div>
        <div style={{ color:'#7a6a8a', fontSize:13 }}>Chargement…</div>
      </div>
    </div>
  )
  if (pub) return user ? <Navigate to="/" replace /> : children
  return user ? children : <Navigate to="/login" replace />
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Guard pub><AuthPage /></Guard>} />
        <Route path="/*" element={<Guard><AppPage /></Guard>} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
)
