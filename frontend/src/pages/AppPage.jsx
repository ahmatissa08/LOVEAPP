import { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from '../context/AuthContext'
import Chat from '../components/Chat'
import LocationMap from '../components/LocationMap'
import Gallery from '../components/Gallery'
import Calendar from '../components/Calendar'
import Settings from '../components/Settings'
import CoupleBar from '../components/CoupleBar'
import Mood from '../components/Mood'
import JarOfLove from '../components/JarOfLove'
import MemoriesMap from '../components/MemoriesMap'
import Profile from '../components/Profile'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const NAV = [
  { id: 'home',      icon: '💕', label: 'Accueil' },
  { id: 'chat',      icon: '💬', label: 'Messages' },
  { id: 'location',  icon: '📍', label: 'Localisation' },
  { id: 'gallery',   icon: '🖼',  label: 'Photos' },
  { id: 'calendar',  icon: '📅', label: 'Calendrier' },
  { id: 'jar',       icon: '💝', label: 'Jar of Love' },
  { id: 'memories',  icon: '🗺️', label: 'Souvenirs' },
  { id: 'profile',   icon: '👤', label: 'Profil' },
]

export default function AppPage() {
  const { user, logout } = useAuth()
  const [tab, setTab] = useState('home')
  const [connected, setConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState([])
  const [unread, setUnread] = useState(0)
  const [jarUnread, setJarUnread] = useState(0)
  const socketRef = useRef(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return
    const socket = io(API_BASE, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 1000,
    })
    socketRef.current = socket

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))
    socket.on('connect_error', e => console.error('Socket:', e.message))
    socket.on('online_users', setOnlineUsers)

    socket.on('new_message', msg => {
      if (msg.senderId !== user?.id) {
        if (tab !== 'chat') setUnread(n => n + 1)
        showToast(`💬 ${msg.senderName}: ${msg.text || '📸'}`)
        notify(`💕 ${msg.senderName}`, msg.text || 'Nouveau message')
      }
    })
    socket.on('mood_update', ({ name, emoji, label }) => {
      showToast(`${emoji} ${name} se sent "${label}"`)
    })
    socket.on('jar_new_note', ({ authorName }) => {
      if (tab !== 'jar') setJarUnread(n => n + 1)
      showToast(`💝 ${authorName} t'a laissé un mot doux !`)
      notify('💝 Jar of Love', `${authorName} t'a laissé un mot doux !`)
    })
    socket.on('calendar_event_added', e => showToast(`📅 Nouvel événement: ${e.title}`))
    socket.on('memory_added', m => showToast(`🗺️ Nouveau souvenir: ${m.title}`))
    socket.on('push_notification', ({ from, body }) => {
      showToast(`🔔 ${from}: ${body}`)
      notify(`💕 ${from}`, body)
    })

    return () => socket.disconnect()
  }, [user])

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default')
      Notification.requestPermission()
  }, [])

  const notify = (title, body) => {
    if (Notification.permission === 'granted' && document.hidden)
      new Notification(title, { body, icon: '/icon-192.png' })
  }

  const showToast = (msg) => {
    const el = document.getElementById('__toast')
    if (!el) return
    el.textContent = msg
    el.style.opacity = '1'
    el.style.transform = 'translateY(0)'
    clearTimeout(el._t)
    el._t = setTimeout(() => {
      el.style.opacity = '0'
      el.style.transform = 'translateY(8px)'
    }, 3500)
  }

  const goTab = (id) => {
    setTab(id)
    if (id === 'chat') setUnread(0)
    if (id === 'jar') setJarUnread(0)
  }

  const partner = onlineUsers.find(u => u.userId !== user?.id)
  const socket = socketRef.current

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0c0c0e', fontFamily: "'DM Sans', system-ui, sans-serif", overflow: 'hidden' }}>

      {/* ── SIDEBAR ── */}
      <div style={{ width: 220, background: '#0f0f14', borderRight: '1px solid #1a1a24', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>

        {/* Brand */}
        <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid #1a1a24' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#e8507a,#c44fd4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>💕</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#fff', letterSpacing: '-0.3px' }}>LoveApp</div>
              <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4, color: connected ? '#4ade80' : '#7a6a8a' }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: connected ? '#4ade80' : '#7a6a8a', display: 'inline-block' }} />
                {connected ? 'Connecté' : 'Connexion…'}
              </div>
            </div>
          </div>
        </div>

        {/* Partner */}
        <div style={{ padding: '12px 14px', borderBottom: '1px solid #1a1a24' }}>
          <div style={{ fontSize: 10, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>Partenaire</div>
          {partner ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#c44fd4,#7050d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: 12 }}>
                  {partner.name[0].toUpperCase()}
                </div>
                <div style={{ position: 'absolute', bottom: 0, right: 0, width: 8, height: 8, borderRadius: '50%', background: '#4ade80', border: '2px solid #0f0f14' }} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{partner.name}</div>
                <div style={{ fontSize: 10, color: '#4ade80' }}>En ligne</div>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: '#7a6a8a' }}>En attente…</div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '8px', display: 'flex', flexDirection: 'column', gap: 1, overflowY: 'auto' }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => goTab(n.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: tab === n.id ? 600 : 400, textAlign: 'left', position: 'relative', background: tab === n.id ? 'rgba(232,80,122,0.12)' : 'transparent', color: tab === n.id ? '#e8507a' : '#9a8aaa', transition: 'all .12s' }}
              onMouseOver={e => { if (tab !== n.id) { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#f0eaf5' } }}
              onMouseOut={e => { if (tab !== n.id) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9a8aaa' } }}>
              {tab === n.id && <div style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3, borderRadius: '0 3px 3px 0', background: '#e8507a' }} />}
              <span style={{ fontSize: 15, width: 18, textAlign: 'center', flexShrink: 0 }}>{n.icon}</span>
              <span style={{ flex: 1 }}>{n.label}</span>
              {n.id === 'chat' && unread > 0 && <span style={{ background: '#e8507a', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>{unread}</span>}
              {n.id === 'jar' && jarUnread > 0 && <span style={{ background: '#c44fd4', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>{jarUnread}</span>}
            </button>
          ))}
        </nav>

        {/* User footer */}
        <div style={{ padding: '12px 14px', borderTop: '1px solid #1a1a24' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#1e1e2a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
              <div style={{ fontSize: 10, color: '#7a6a8a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</div>
            </div>
          </div>
          <button onClick={logout}
            style={{ width: '100%', padding: '6px 0', borderRadius: 7, border: '1px solid #1e1e2a', background: 'transparent', color: '#7a6a8a', fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s' }}
            onMouseOver={e => { e.currentTarget.style.borderColor = '#e8507a'; e.currentTarget.style.color = '#e8507a' }}
            onMouseOut={e => { e.currentTarget.style.borderColor = '#1e1e2a'; e.currentTarget.style.color = '#7a6a8a' }}>
            Déconnexion
          </button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {tab === 'home'     && <HomePage socket={socket} partner={partner} goTab={goTab} />}
        {tab === 'chat'     && <Chat socket={socket} connected={connected} />}
        {tab === 'location' && <LocationMap socket={socket} />}
        {tab === 'gallery'  && <Gallery socket={socket} />}
        {tab === 'calendar' && <Calendar socket={socket} />}
        {tab === 'jar'      && <JarOfLove socket={socket} />}
        {tab === 'memories' && <MemoriesMap socket={socket} />}
        {tab === 'profile'  && <Profile socket={socket} partner={partner} />}
        {tab === 'settings' && <Settings socket={socket} partner={partner} />}
      </div>

      {/* Toast */}
      <div id="__toast" style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%) translateY(8px)', background: '#1a1625', border: '1px solid #2a2040', color: '#f0eaf5', padding: '10px 20px', borderRadius: 20, fontSize: 13, opacity: 0, transition: 'all .3s', pointerEvents: 'none', whiteSpace: 'nowrap', maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', zIndex: 9999, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }} />
    </div>
  )
}

// ── HOME PAGE ──
function HomePage({ socket, partner, goTab }) {
  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: '#fff', letterSpacing: '-0.5px' }}>Bonjour 💕</h1>
        <p style={{ color: '#7a6a8a', fontSize: 13, marginTop: 3 }}>
          {partner ? `${partner.name} est en ligne` : 'En attente de votre partenaire'}
        </p>
      </div>

      <CoupleBar partner={partner} />
      <Mood socket={socket} />

      <div>
        <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10 }}>Accès rapide</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[
            { id: 'chat',     icon: '💬', label: 'Messages',    desc: 'Discutez en temps réel' },
            { id: 'location', icon: '📍', label: 'Localisation', desc: 'Où êtes-vous ?' },
            { id: 'gallery',  icon: '🖼',  label: 'Photos',       desc: 'Vos souvenirs' },
            { id: 'calendar', icon: '📅', label: 'Calendrier',   desc: 'Vos événements' },
            { id: 'jar',      icon: '💝', label: 'Jar of Love',  desc: 'Mots doux' },
            { id: 'memories', icon: '🗺️', label: 'Souvenirs',    desc: 'Carte des lieux' },
          ].map(c => (
            <button key={c.id} onClick={() => goTab(c.id)}
              style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 12, padding: '14px 12px', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', transition: 'all .2s' }}
              onMouseOver={e => { e.currentTarget.style.borderColor = 'rgba(232,80,122,0.35)'; e.currentTarget.style.background = 'rgba(232,80,122,0.05)' }}
              onMouseOut={e => { e.currentTarget.style.borderColor = '#1e1e2a'; e.currentTarget.style.background = '#111116' }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{c.icon}</div>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#f0eaf5' }}>{c.label}</div>
              <div style={{ fontSize: 11, color: '#7a6a8a', marginTop: 2 }}>{c.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <PwaInstallBanner />
    </div>
  )
}

function PwaInstallBanner() {
  const [prompt, setPrompt] = useState(null)
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('pwa-dismissed') === '1')
  useEffect(() => {
    const h = e => { e.preventDefault(); setPrompt(e) }
    window.addEventListener('beforeinstallprompt', h)
    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])
  if (!prompt || dismissed) return null
  const install = async () => { prompt.prompt(); const { outcome } = await prompt.userChoice; if (outcome === 'accepted') setPrompt(null) }
  const dismiss = () => { setDismissed(true); localStorage.setItem('pwa-dismissed', '1') }
  return (
    <div style={{ background: 'linear-gradient(135deg,rgba(232,80,122,0.08),rgba(196,79,212,0.06))', border: '1px solid rgba(232,80,122,0.18)', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ fontSize: 22, flexShrink: 0 }}>📲</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 13 }}>Installer LoveApp</div>
        <div style={{ fontSize: 11, color: '#9a8aaa', marginTop: 1 }}>Accédez depuis votre écran d'accueil</div>
      </div>
      <button onClick={install} style={{ padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600, background: 'linear-gradient(135deg,#e8507a,#c44fd4)', color: '#fff', flexShrink: 0 }}>Installer</button>
      <button onClick={dismiss} style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #2a2040', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, background: 'transparent', color: '#7a6a8a', flexShrink: 0 }}>✕</button>
    </div>
  )
}
