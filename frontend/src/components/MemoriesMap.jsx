import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const MEMORY_TYPES = [
  { id: 'first_meet',  emoji: '💑', label: 'Première rencontre',  color: '#e8507a' },
  { id: 'first_date',  emoji: '🌹', label: 'Premier rendez-vous', color: '#c44fd4' },
  { id: 'restaurant',  emoji: '🍽️', label: 'Restaurant',          color: '#f0c060' },
  { id: 'travel',      emoji: '✈️', label: 'Voyage',               color: '#5080d4' },
  { id: 'home',        emoji: '🏠', label: 'Chez nous',            color: '#50c4a4' },
  { id: 'special',     emoji: '⭐', label: 'Moment spécial',       color: '#e8a030' },
  { id: 'other',       emoji: '📍', label: 'Autre',                color: '#9a8aaa' },
]

function makeIcon(emoji, color) {
  return new L.DivIcon({
    html: `<div style="width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
      <span style="transform:rotate(45deg);font-size:16px;line-height:1;">${emoji}</span>
    </div>`,
    iconSize: [36, 36], iconAnchor: [18, 36], className: '',
  })
}

function ClickHandler({ onMapClick }) {
  useMapEvents({ click: e => onMapClick(e.latlng) })
  return null
}

export default function MemoriesMap({ socket }) {
  const { user } = useAuth()
  const [memories, setMemories] = useState([])
  const [adding, setAdding] = useState(false)
  const [pendingLatLng, setPendingLatLng] = useState(null)
  const [form, setForm] = useState({ title: '', type: 'special', note: '', date: '', emoji: '⭐' })
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    api.get('/memories').then(r => setMemories(r.data)).catch(console.error)
  }, [])

  useEffect(() => {
    if (!socket) return
    socket.on('memory_added', m => setMemories(p => [...p, m]))
    socket.on('memory_deleted', id => setMemories(p => p.filter(m => m._id !== id)))
    return () => { socket.off('memory_added'); socket.off('memory_deleted') }
  }, [socket])

  const handleMapClick = (latlng) => {
    if (!adding) return
    setPendingLatLng(latlng)
  }

  const saveMemory = async () => {
    if (!form.title || !pendingLatLng) return
    setSaving(true)
    try {
      const mtype = MEMORY_TYPES.find(t => t.id === form.type)
      const { data } = await api.post('/memories', {
        title: form.title, lat: pendingLatLng.lat, lng: pendingLatLng.lng,
        type: form.type, note: form.note, date: form.date,
        emoji: mtype?.emoji || '📍',
      })
      setMemories(p => [...p, data])
      if (socket) socket.emit('memory_add', data)
      setPendingLatLng(null)
      setForm({ title: '', type: 'special', note: '', date: '', emoji: '⭐' })
      setAdding(false)
    } catch(e) { console.error(e) }
    setSaving(false)
  }

  const del = async (memory) => {
    if (!confirm(`Supprimer "${memory.title}" ?`)) return
    await api.delete(`/memories/${memory._id}`)
    setMemories(p => p.filter(m => m._id !== memory._id))
    if (socket) socket.emit('memory_delete', memory._id)
    setSelected(null)
  }

  const defaultCenter = memories.length > 0
    ? [memories[0].lat, memories[0].lng]
    : [33.5731, -7.5898] // Casablanca

  const inp = { background: '#0c0c0e', border: '1px solid #1e1e2a', color: '#f0eaf5', borderRadius: 8, padding: '8px 12px', fontSize: 13, fontFamily: 'inherit', outline: 'none', width: '100%' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid #1e1e2a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>🗺️ Carte des souvenirs</div>
          <div style={{ fontSize: 12, color: '#7a6a8a' }}>
            {adding ? '📍 Clique sur la carte pour épingler un souvenir' : `${memories.length} souvenir${memories.length !== 1 ? 's' : ''} épinglé${memories.length !== 1 ? 's' : ''}`}
          </div>
        </div>
        <button onClick={() => { setAdding(s => !s); setPendingLatLng(null) }}
          style={{ padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: '#fff', transition: 'all .2s',
            background: adding ? 'rgba(232,80,122,0.12)' : 'linear-gradient(135deg,#e8507a,#c44fd4)',
            color: adding ? '#e8507a' : '#fff',
            border: `1px solid ${adding ? 'rgba(232,80,122,0.3)' : 'transparent'}`,
          }}>
          {adding ? '✕ Annuler' : '+ Épingler'}
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Map */}
        <div style={{ flex: 1, position: 'relative' }}>
          <MapContainer center={defaultCenter} zoom={memories.length > 0 ? 13 : 5} style={{ height: '100%', width: '100%' }} zoomControl={true}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap" />
            <ClickHandler onMapClick={handleMapClick} />

            {/* Pending pin */}
            {pendingLatLng && (
              <Marker position={[pendingLatLng.lat, pendingLatLng.lng]}>
                <Popup><div style={{ color: '#111', fontFamily: 'inherit' }}>📝 Nouveau souvenir ici</div></Popup>
              </Marker>
            )}

            {/* Memory pins */}
            {memories.map(m => {
              const mtype = MEMORY_TYPES.find(t => t.id === m.type) || MEMORY_TYPES[6]
              return (
                <Marker key={m._id} position={[m.lat, m.lng]} icon={makeIcon(mtype.emoji, mtype.color)}
                  eventHandlers={{ click: () => setSelected(m) }}>
                  <Popup>
                    <div style={{ fontFamily: 'inherit', color: '#111', minWidth: 160 }}>
                      <strong>{mtype.emoji} {m.title}</strong><br />
                      {m.note && <><span style={{ fontSize: 12, color: '#555' }}>{m.note}</span><br /></>}
                      {m.date && <><span style={{ fontSize: 11, color: '#888' }}>{new Date(m.date).toLocaleDateString('fr-FR')}</span><br /></>}
                      <span style={{ fontSize: 11, color: '#888' }}>par {m.authorName}</span>
                      {m.authorId === user?.id && (
                        <button onClick={() => del(m)} style={{ display: 'block', marginTop: 6, fontSize: 11, color: '#e8507a', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                          Supprimer
                        </button>
                      )}
                    </div>
                  </Popup>
                </Marker>
              )
            })}
          </MapContainer>

          {/* Legend */}
          <div style={{ position: 'absolute', bottom: 16, left: 16, zIndex: 1000, background: 'rgba(10,8,16,0.9)', backdropFilter: 'blur(8px)', border: '1px solid #2a2040', borderRadius: 12, padding: '10px 14px' }}>
            <div style={{ fontSize: 10, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>Légende</div>
            {MEMORY_TYPES.slice(0, 5).map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#9a8aaa', marginBottom: 3 }}>
                <span>{t.emoji}</span><span>{t.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Side panel: add form or memory list */}
        <div style={{ width: 280, borderLeft: '1px solid #1e1e2a', background: '#0f0f14', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {pendingLatLng ? (
            /* Add form */
            <div style={{ padding: 16, overflowY: 'auto' }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 14 }}>📍 Nouveau souvenir</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: '#7a6a8a', marginBottom: 4 }}>Titre *</div>
                  <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} placeholder="Ex: Notre premier café" style={inp} />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#7a6a8a', marginBottom: 4 }}>Type</div>
                  <select value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))} style={inp}>
                    {MEMORY_TYPES.map(t => <option key={t.id} value={t.id}>{t.emoji} {t.label}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#7a6a8a', marginBottom: 4 }}>Date</div>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({...f, date: e.target.value}))} style={inp} />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#7a6a8a', marginBottom: 4 }}>Note</div>
                  <textarea value={form.note} onChange={e => setForm(f => ({...f, note: e.target.value}))} placeholder="Un souvenir à noter…" rows={3}
                    style={{ ...inp, resize: 'none', lineHeight: 1.5 }} />
                </div>
                <div style={{ fontSize: 11, color: '#7a6a8a' }}>
                  📍 {pendingLatLng.lat.toFixed(4)}, {pendingLatLng.lng.toFixed(4)}
                </div>
                <button onClick={saveMemory} disabled={saving || !form.title}
                  style={{ padding: '10px 0', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13,
                    background: form.title ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : '#1e1e2a', color: '#fff' }}>
                  {saving ? '⏳ Sauvegarde…' : 'Épingler le souvenir ❤️'}
                </button>
              </div>
            </div>
          ) : (
            /* Memory list */
            <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
              <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10, paddingLeft: 4 }}>
                Tous les souvenirs
              </div>
              {memories.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#7a6a8a', fontSize: 12, padding: '30px 10px' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>🗺️</div>
                  <p>Cliquez sur "+ Épingler"<br />puis sur la carte</p>
                </div>
              ) : (
                memories.map(m => {
                  const mtype = MEMORY_TYPES.find(t => t.id === m.type) || MEMORY_TYPES[6]
                  return (
                    <div key={m._id}
                      style={{ padding: '10px 12px', borderRadius: 10, marginBottom: 6, cursor: 'pointer', border: '1px solid #1e1e2a', background: selected?._id === m._id ? 'rgba(232,80,122,0.08)' : '#111116', transition: 'all .15s' }}
                      onClick={() => setSelected(m)}
                      onMouseOver={e => { if (selected?._id !== m._id) e.currentTarget.style.background = 'rgba(255,255,255,0.03)' }}
                      onMouseOut={e => { if (selected?._id !== m._id) e.currentTarget.style.background = '#111116' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 18 }}>{mtype.emoji}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</div>
                          <div style={{ fontSize: 11, color: '#7a6a8a' }}>{mtype.label} · {m.authorName}</div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
