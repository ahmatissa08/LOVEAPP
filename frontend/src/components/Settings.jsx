import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Settings({ socket, partner }) {
  const { user } = useAuth()
  const [notifPerm, setNotifPerm] = useState(Notification.permission)
  const [testSent, setTestSent] = useState(false)

  const requestNotif = async () => {
    const p = await Notification.requestPermission()
    setNotifPerm(p)
  }

  const sendPing = () => {
    if (!socket) return
    socket.emit('send_notification', { title: '💕 Coucou !', body: `${user?.name} pense à toi 💕` })
    setTestSent(true)
    setTimeout(() => setTestSent(false), 3000)
  }

  const row = (label, value, extra) => (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 0', borderBottom:'1px solid #1e1e2a' }}>
      <div>
        <div style={{ fontSize:14, fontWeight:500 }}>{label}</div>
        {extra && <div style={{ fontSize:12, color:'#7a6a8a', marginTop:2 }}>{extra}</div>}
      </div>
      {value}
    </div>
  )

  const badge = (color, text) => (
    <span style={{ background:`rgba(${color},0.15)`, color:`rgb(${color})`, borderRadius:20, padding:'3px 10px', fontSize:12, fontWeight:600 }}>{text}</span>
  )

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflowY:'auto' }}>
      <div style={{ padding:'16px 24px', borderBottom:'1px solid #1e1e2a' }}>
        <div style={{ fontWeight:700, fontSize:15 }}>Paramètres</div>
        <div style={{ fontSize:12, color:'#7a6a8a' }}>Gérez votre application</div>
      </div>

      <div style={{ padding:'20px 24px', maxWidth:520 }}>

        {/* Profile */}
        <div style={{ fontSize:11, color:'#7a6a8a', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:12 }}>Profil</div>
        <div style={{ background:'#111116', border:'1px solid #1e1e2a', borderRadius:14, padding:'0 16px' }}>
          {row('Prénom', <span style={{ fontSize:14, color:'#f0eaf5' }}>{user?.name}</span>)}
          {row('Email', <span style={{ fontSize:13, color:'#7a6a8a' }}>{user?.email}</span>)}
        </div>

        {/* Partenaire */}
        <div style={{ fontSize:11, color:'#7a6a8a', textTransform:'uppercase', letterSpacing:'0.8px', margin:'20px 0 12px' }}>Partenaire</div>
        <div style={{ background:'#111116', border:'1px solid #1e1e2a', borderRadius:14, padding:'0 16px' }}>
          {row('Statut', partner ? badge('74,222,128', '● En ligne') : badge('122,106,138', '○ Hors ligne'))}
          {row('Nom', <span style={{ fontSize:14 }}>{partner?.name || '—'}</span>)}
        </div>

        {/* Notifications */}
        <div style={{ fontSize:11, color:'#7a6a8a', textTransform:'uppercase', letterSpacing:'0.8px', margin:'20px 0 12px' }}>Notifications</div>
        <div style={{ background:'#111116', border:'1px solid #1e1e2a', borderRadius:14, padding:'0 16px' }}>
          {row(
            'Notifications navigateur',
            notifPerm === 'granted' ? badge('74,222,128', '✓ Activées') :
            notifPerm === 'denied' ? badge('232,80,122', '✗ Bloquées') :
            <button onClick={requestNotif}
              style={{ padding:'7px 14px', borderRadius:8, border:'none', cursor:'pointer', fontSize:12, fontFamily:'inherit', fontWeight:600, background:'linear-gradient(135deg,#e8507a,#c44fd4)', color:'#fff' }}>
              Activer
            </button>,
            notifPerm === 'denied' ? 'Autorisez les notifications dans les paramètres du navigateur' : 'Recevez des alertes même si l\'onglet est en arrière-plan'
          )}
          {row(
            'Envoyer un "coucou"',
            <button onClick={sendPing} disabled={!partner}
              style={{ padding:'7px 14px', borderRadius:8, border:'none', cursor:'pointer', fontSize:12, fontFamily:'inherit', fontWeight:600,
                background: partner ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : '#1e1e2a', color: partner ? '#fff' : '#7a6a8a' }}>
              {testSent ? '✓ Envoyé !' : '💕 Ping'}
            </button>,
            'Envoie une petite notification à ton/ta partenaire'
          )}
        </div>

        {/* Infos */}
        <div style={{ fontSize:11, color:'#7a6a8a', textTransform:'uppercase', letterSpacing:'0.8px', margin:'20px 0 12px' }}>À propos</div>
        <div style={{ background:'#111116', border:'1px solid #1e1e2a', borderRadius:14, padding:'0 16px' }}>
          {row('Version', <span style={{ fontSize:13, color:'#7a6a8a' }}>1.0.0</span>)}
          {row('Stack', <span style={{ fontSize:12, color:'#7a6a8a' }}>Node.js · React · Socket.io</span>)}
        </div>
      </div>
    </div>
  )
}
