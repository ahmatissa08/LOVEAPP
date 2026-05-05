import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

const MOODS = [
  { emoji: '😍', label: 'Amoureux·se' },
  { emoji: '😊', label: 'Heureux·se' },
  { emoji: '🥰', label: 'Câlin·e' },
  { emoji: '😴', label: 'Fatigué·e' },
  { emoji: '🤩', label: 'Excité·e' },
  { emoji: '😌', label: 'Serein·e' },
  { emoji: '🥺', label: 'Mélancolique' },
  { emoji: '😤', label: 'Stressé·e' },
  { emoji: '😢', label: 'Triste' },
  { emoji: '🤒', label: 'Malade' },
]

function timeAgo(ts) {
  if (!ts) return ''
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'à l\'instant'
  if (s < 3600) return `il y a ${Math.floor(s / 60)}min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)}h`
  return `il y a ${Math.floor(s / 86400)}j`
}

export default function Mood({ socket }) {
  const { user } = useAuth()
  const [moods, setMoods] = useState([])
  const [myMood, setMyMood] = useState(null)
  const [partnerMood, setPartnerMood] = useState(null)
  const [note, setNote] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/couple/moods').then(r => {
      setMoods(r.data)
      const mine = r.data.find(m => m.userId === user?.id)
      const partner = r.data.find(m => m.userId !== user?.id)
      if (mine) setMyMood(mine)
      if (partner) setPartnerMood(partner)
    }).catch(console.error)
  }, [user])

  useEffect(() => {
    if (!socket) return
    const onMood = (data) => {
      if (data.userId !== user?.id) setPartnerMood(data)
      else setMyMood(data)
    }
    socket.on('mood_update', onMood)
    return () => socket.off('mood_update', onMood)
  }, [socket, user])

  const selectMood = async (mood) => {
    setSaving(true)
    try {
      await api.post('/couple/mood', { emoji: mood.emoji, label: mood.label, note })
      const updated = { emoji: mood.emoji, label: mood.label, note, updatedAt: Date.now(), userId: user?.id, userName: user?.name }
      setMyMood(updated)
      if (socket) socket.emit('set_mood', updated)
      setShowPicker(false)
      setNote('')
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  return (
    <div style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>💭 Humeur du jour</div>
        <button onClick={() => setShowPicker(s => !s)}
          style={{ fontSize: 12, padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600,
            background: showPicker ? 'rgba(232,80,122,0.15)' : 'rgba(255,255,255,0.06)', color: showPicker ? '#e8507a' : '#9a8aaa' }}>
          {myMood ? 'Changer' : '+ Ma humeur'}
        </button>
      </div>

      {/* Current moods */}
      <div style={{ display: 'flex', gap: 12 }}>
        {/* Me */}
        <div style={{ flex: 1, background: '#0c0c0e', borderRadius: 12, padding: 14, textAlign: 'center', border: '1px solid #1e1e2a' }}>
          <div style={{ fontSize: 11, color: '#7a6a8a', marginBottom: 8 }}>Moi</div>
          {myMood ? (
            <>
              <div style={{ fontSize: 36, marginBottom: 6 }}>{myMood.emoji}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#f0eaf5' }}>{myMood.label}</div>
              {myMood.note && <div style={{ fontSize: 11, color: '#7a6a8a', marginTop: 4, fontStyle: 'italic' }}>"{myMood.note}"</div>}
              <div style={{ fontSize: 10, color: '#7a6a8a', marginTop: 6 }}>{timeAgo(myMood.updatedAt)}</div>
            </>
          ) : (
            <div style={{ fontSize: 28, opacity: 0.3 }}>?</div>
          )}
        </div>

        {/* Partner */}
        <div style={{ flex: 1, background: '#0c0c0e', borderRadius: 12, padding: 14, textAlign: 'center', border: '1px solid #1e1e2a' }}>
          <div style={{ fontSize: 11, color: '#7a6a8a', marginBottom: 8 }}>
            {partnerMood?.userName || 'Partenaire'}
          </div>
          {partnerMood ? (
            <>
              <div style={{ fontSize: 36, marginBottom: 6 }}>{partnerMood.emoji}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#f0eaf5' }}>{partnerMood.label}</div>
              {partnerMood.note && <div style={{ fontSize: 11, color: '#7a6a8a', marginTop: 4, fontStyle: 'italic' }}>"{partnerMood.note}"</div>}
              <div style={{ fontSize: 10, color: '#7a6a8a', marginTop: 6 }}>{timeAgo(partnerMood.updatedAt)}</div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 28, opacity: 0.3 }}>💤</div>
              <div style={{ fontSize: 11, color: '#7a6a8a', marginTop: 6 }}>En attente…</div>
            </>
          )}
        </div>
      </div>

      {/* Mood picker */}
      {showPicker && (
        <div style={{ marginTop: 14, background: '#0c0c0e', borderRadius: 12, padding: 14, border: '1px solid #1e1e2a' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {MOODS.map(m => (
              <button key={m.emoji} onClick={() => selectMood(m)} disabled={saving}
                title={m.label}
                style={{ fontSize: 24, background: 'none', border: '1px solid #1e1e2a', borderRadius: 10, padding: '6px 10px', cursor: 'pointer', transition: 'all .15s' }}
                onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.2)'; e.currentTarget.style.borderColor = '#e8507a' }}
                onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.borderColor = '#1e1e2a' }}>
                {m.emoji}
              </button>
            ))}
          </div>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ajouter une note (optionnel)…"
            style={{ width: '100%', background: '#111116', border: '1px solid #1e1e2a', borderRadius: 8, padding: '8px 12px', color: '#f0eaf5', fontSize: 12, fontFamily: 'inherit', outline: 'none' }} />
        </div>
      )}
    </div>
  )
}
