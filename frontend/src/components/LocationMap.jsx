import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const meIcon = new L.DivIcon({
  html: `<div style="background:linear-gradient(135deg,#e8507a,#c44fd4);width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 4px 12px rgba(232,80,122,0.5)"></div>`,
  iconSize: [28, 28], iconAnchor: [14, 28], className: ''
})
const partnerIcon = new L.DivIcon({
  html: `<div style="background:linear-gradient(135deg,#c44fd4,#7050d4);width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 4px 12px rgba(196,79,212,0.5)"></div>`,
  iconSize: [28, 28], iconAnchor: [14, 28], className: ''
})

function FlyTo({ coords }) {
  const map = useMap()
  useEffect(() => { if (coords) map.flyTo(coords, map.getZoom(), { animate: true, duration: 1 }) }, [coords])
  return null
}

function calcDist(lat1, lng1, lat2, lng2) {
  const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2
  const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return d < 1 ? `${Math.round(d*1000)} m` : `${d.toFixed(1)} km`
}

export default function LocationMap({ socket }) {
  const { user } = useAuth()
  const [myLoc, setMyLoc] = useState(null)
  const [partnerLoc, setPartnerLoc] = useState(null)
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState('')
  const [flyTo, setFlyTo] = useState(null)
  const watchRef = useRef(null)

  useEffect(() => {
    api.get('/locations').then(r => {
      r.data.forEach(l => {
        if (l.userId === user?.id) setMyLoc(l)
        else setPartnerLoc(l)
      })
    }).catch(console.error)
  }, [user])

  useEffect(() => {
    if (!socket) return
    const onLoc = (data) => {
      if (data.userId !== user?.id) { setPartnerLoc(data) }
    }
    socket.on('location_update', onLoc)
    return () => socket.off('location_update', onLoc)
  }, [socket, user])

  const startSharing = () => {
    if (!navigator.geolocation) { setError('Géolocalisation non supportée par ce navigateur'); return }
    setError('')
    const emit = (pos) => {
      const { latitude: lat, longitude: lng, accuracy } = pos.coords
      const loc = { lat, lng, accuracy, userName: user?.name, updatedAt: Date.now() }
      setMyLoc(loc)
      setFlyTo([lat, lng])
      api.post('/locations', { lat, lng, accuracy }).catch(console.error)
      if (socket) socket.emit('update_location', { lat, lng, accuracy })
    }
    navigator.geolocation.getCurrentPosition(emit, () => setError("Impossible d'accéder à votre position. Vérifiez les permissions."))
    watchRef.current = navigator.geolocation.watchPosition(emit, () => {}, { enableHighAccuracy: true, maximumAge: 15000 })
    setSharing(true)
  }

  const stopSharing = () => {
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current)
    setSharing(false)
  }

  useEffect(() => () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current) }, [])

  const defaultCenter = myLoc ? [myLoc.lat, myLoc.lng] : partnerLoc ? [partnerLoc.lat, partnerLoc.lng] : [33.5731, -7.5898]

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%' }}>
      {/* Header */}
      <div style={{ padding:'16px 24px', borderBottom:'1px solid #1e1e2a', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontWeight:700, fontSize:15 }}>Localisation live</div>
          <div style={{ fontSize:12, color:'#7a6a8a' }}>
            {myLoc && partnerLoc ? `Distance: ${calcDist(myLoc.lat, myLoc.lng, partnerLoc.lat, partnerLoc.lng)} entre vous` : 'Partagez votre position pour commencer'}
          </div>
        </div>
        <button onClick={sharing ? stopSharing : startSharing}
          style={{ padding:'9px 18px', borderRadius:10, cursor:'pointer', fontFamily:'inherit', fontSize:13, fontWeight:600, transition:'all .2s',
            background: sharing ? 'rgba(232,80,122,0.2)' : 'linear-gradient(135deg,#e8507a,#c44fd4)',
            color: sharing ? '#e8507a' : '#fff',
            border: sharing ? '1px solid rgba(232,80,122,0.3)' : '1px solid transparent',
          }}>
          {sharing ? '⏹ Arrêter' : '▶ Partager ma position'}
        </button>
      </div>

      {error && (
        <div style={{ margin:'12px 24px', background:'rgba(232,80,122,0.08)', border:'1px solid rgba(232,80,122,0.2)', color:'#e8507a', borderRadius:10, padding:'10px 14px', fontSize:13 }}>
          ⚠️ {error}
        </div>
      )}

      {/* MAP */}
      <div style={{ flex:1, position:'relative', minHeight:0 }}>
        <MapContainer center={defaultCenter} zoom={15} style={{ height:'100%', width:'100%' }} zoomControl={true}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap contributors'
          />
          {flyTo && <FlyTo coords={flyTo} />}
          {myLoc && (
            <Marker position={[myLoc.lat, myLoc.lng]} icon={meIcon}>
              <Popup>
                <div style={{ fontFamily:'inherit', color:'#111' }}>
                  <strong>📍 Moi ({user?.name})</strong><br/>
                  {myLoc.lat?.toFixed(5)}, {myLoc.lng?.toFixed(5)}<br/>
                  <small style={{ color:'#666' }}>Mis à jour {myLoc.updatedAt ? new Date(myLoc.updatedAt).toLocaleTimeString('fr-FR') : '—'}</small>
                </div>
              </Popup>
            </Marker>
          )}
          {partnerLoc && (
            <Marker position={[partnerLoc.lat, partnerLoc.lng]} icon={partnerIcon}>
              <Popup>
                <div style={{ fontFamily:'inherit', color:'#111' }}>
                  <strong>💕 {partnerLoc.userName || 'Partenaire'}</strong><br/>
                  {partnerLoc.lat?.toFixed(5)}, {partnerLoc.lng?.toFixed(5)}<br/>
                  <small style={{ color:'#666' }}>Mis à jour {partnerLoc.updatedAt ? new Date(partnerLoc.updatedAt).toLocaleTimeString('fr-FR') : '—'}</small>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Legend */}
        <div style={{ position:'absolute', bottom:16, left:16, zIndex:1000, background:'rgba(10,8,16,0.85)', backdropFilter:'blur(8px)', border:'1px solid #2a2040', borderRadius:12, padding:'10px 14px', fontSize:12 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
            <div style={{ width:12, height:12, borderRadius:'50%', background:'linear-gradient(135deg,#e8507a,#c44fd4)' }}/>
            <span>Moi {sharing ? '● live' : ''}</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:12, height:12, borderRadius:'50%', background:'linear-gradient(135deg,#c44fd4,#7050d4)' }}/>
            <span>{partnerLoc ? `${partnerLoc.userName || 'Partenaire'} ● live` : 'Partenaire (hors ligne)'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
