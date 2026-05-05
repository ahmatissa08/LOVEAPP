import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

const JAR_EMOJIS = ['💝','💌','🌸','✨','🥰','💫','🌟','💖','🫶','🌷']

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return "à l'instant"
  if (s < 3600) return `il y a ${Math.floor(s/60)}min`
  if (s < 86400) return `il y a ${Math.floor(s/3600)}h`
  return `il y a ${Math.floor(s/86400)}j`
}

export default function JarOfLove({ socket }) {
  const { user } = useAuth()
  const [notes, setNotes] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [text, setText] = useState('')
  const [emoji, setEmoji] = useState('💝')
  const [saving, setSaving] = useState(false)
  const [opening, setOpening] = useState(null) // noteId being animated
  const [revealed, setRevealed] = useState(new Set()) // opened this session

  useEffect(() => {
    api.get('/jar').then(r => setNotes(r.data)).catch(console.error)
  }, [])

  useEffect(() => {
    if (!socket) return
    socket.on('jar_new_note', note => setNotes(p => [note, ...p]))
    socket.on('jar_note_opened', id => setNotes(p => p.map(n => n._id === id ? { ...n, opened: true } : n)))
    socket.on('jar_note_deleted', id => setNotes(p => p.filter(n => n._id !== id)))
    return () => { socket.off('jar_new_note'); socket.off('jar_note_opened'); socket.off('jar_note_deleted') }
  }, [socket])

  const addNote = async () => {
    if (!text.trim()) return
    setSaving(true)
    try {
      const { data } = await api.post('/jar', { text, emoji })
      setNotes(p => [data, ...p])
      if (socket) socket.emit('jar_add', data)
      setText(''); setShowAdd(false)
    } catch(e) { console.error(e) }
    setSaving(false)
  }

  const openNote = async (note) => {
    if (revealed.has(note._id) || note.opened) return
    setOpening(note._id)
    setTimeout(async () => {
      setRevealed(s => new Set([...s, note._id]))
      setOpening(null)
      if (!note.opened) {
        await api.patch(`/jar/${note._id}/open`)
        setNotes(p => p.map(n => n._id === note._id ? { ...n, opened: true } : n))
        if (socket) socket.emit('jar_opened', note._id)
      }
    }, 600)
  }

  const del = async (note) => {
    if (note.authorId !== user?.id) return
    await api.delete(`/jar/${note._id}`)
    setNotes(p => p.filter(n => n._id !== note._id))
    if (socket) socket.emit('jar_deleted', note._id)
  }

  const unopened = notes.filter(n => !n.opened && n.authorId !== user?.id)
  const myNotes = notes.filter(n => n.authorId === user?.id)
  const opened = notes.filter(n => n.opened || revealed.has(n._id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid #1e1e2a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>💝 Jar of Love</div>
          <div style={{ fontSize: 12, color: '#7a6a8a' }}>
            {unopened.length > 0 ? `${unopened.length} mot${unopened.length > 1 ? 's' : ''} doux à ouvrir ✨` : 'Des mots doux pour les moments difficiles'}
          </div>
        </div>
        <button onClick={() => setShowAdd(s => !s)}
          style={{ padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: '#fff', background: 'linear-gradient(135deg,#e8507a,#c44fd4)' }}>
          + Écrire
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>

        {/* Add form */}
        {showAdd && (
          <div style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, padding: 18, marginBottom: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Écrire un mot doux 💌</div>
            {/* Emoji selector */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
              {JAR_EMOJIS.map(e => (
                <button key={e} onClick={() => setEmoji(e)}
                  style={{ fontSize: 22, padding: '4px 8px', borderRadius: 8, border: emoji === e ? '2px solid #e8507a' : '1px solid #1e1e2a', background: emoji === e ? 'rgba(232,80,122,0.1)' : 'transparent', cursor: 'pointer', transition: 'all .15s' }}>
                  {e}
                </button>
              ))}
            </div>
            <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Écris quelque chose de beau pour ton/ta partenaire… ce message sera une surprise 🌸"
              rows={4}
              style={{ width: '100%', background: '#0c0c0e', border: '1px solid #1e1e2a', borderRadius: 10, padding: '10px 14px', color: '#f0eaf5', fontSize: 14, resize: 'none', outline: 'none', fontFamily: 'inherit', lineHeight: 1.6 }}
              onFocus={e => e.target.style.borderColor = '#e8507a'}
              onBlur={e => e.target.style.borderColor = '#1e1e2a'}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button onClick={addNote} disabled={saving || !text.trim()}
                style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13,
                  background: text.trim() ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : '#1e1e2a', color: '#fff' }}>
                {saving ? '⏳ Envoi…' : '💌 Mettre dans le jar'}
              </button>
              <button onClick={() => { setShowAdd(false); setText('') }}
                style={{ padding: '10px 16px', borderRadius: 9, border: '1px solid #1e1e2a', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, background: 'transparent', color: '#7a6a8a' }}>
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Notes to open */}
        {unopened.length > 0 && (
          <>
            <div style={{ fontSize: 11, color: '#e8507a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 12 }}>
              ✨ Pour toi — clique pour ouvrir
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
              {unopened.map(note => (
                <div key={note._id} onClick={() => openNote(note)}
                  style={{ cursor: 'pointer', borderRadius: 16, overflow: 'hidden', transition: 'transform .2s',
                    transform: opening === note._id ? 'scale(0.95) rotateY(90deg)' : 'scale(1)',
                  }}
                  onMouseOver={e => e.currentTarget.style.transform = 'scale(1.03)'}
                  onMouseOut={e => { if (opening !== note._id) e.currentTarget.style.transform = 'scale(1)' }}>
                  <div style={{ background: 'linear-gradient(135deg, #3a0f2a, #1f1040)', border: '1px solid rgba(232,80,122,0.25)', borderRadius: 16, padding: '24px 16px', textAlign: 'center', minHeight: 130, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                    <div style={{ fontSize: 40 }}>🎁</div>
                    <div style={{ fontSize: 12, color: '#c44fd4', fontWeight: 600 }}>Un mot doux</div>
                    <div style={{ fontSize: 11, color: '#7a6a8a' }}>de {note.authorName}</div>
                    <div style={{ fontSize: 10, color: 'rgba(232,80,122,0.6)', marginTop: 4 }}>Touche pour ouvrir ✨</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Opened notes */}
        {(opened.length > 0 || myNotes.length > 0) && (
          <>
            <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 12 }}>
              Mots doux
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notes.filter(n => n.opened || revealed.has(n._id) || n.authorId === user?.id).map(note => {
                const isRevealed = revealed.has(note._id)
                const canSee = note.authorId === user?.id || note.opened || isRevealed
                return (
                  <div key={note._id}
                    style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, padding: '14px 16px', display: 'flex', gap: 14, alignItems: 'flex-start',
                      animation: isRevealed ? 'fadeUp .5s ease forwards' : 'none' }}>
                    <div style={{ fontSize: 28, flexShrink: 0 }}>{note.emoji}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {canSee ? (
                        <p style={{ fontSize: 14, lineHeight: 1.6, color: '#f0eaf5', margin: 0 }}>{note.text}</p>
                      ) : (
                        <p style={{ fontSize: 13, color: '#7a6a8a', fontStyle: 'italic', margin: 0 }}>Pas encore ouvert…</p>
                      )}
                      <div style={{ fontSize: 11, color: '#7a6a8a', marginTop: 8, display: 'flex', gap: 10 }}>
                        <span>{note.authorId === user?.id ? 'Toi' : note.authorName}</span>
                        <span>·</span>
                        <span>{timeAgo(note.createdAt)}</span>
                        {note.opened && <span>· ✓ Lu</span>}
                      </div>
                    </div>
                    {note.authorId === user?.id && (
                      <button onClick={() => del(note)} style={{ color: '#7a6a8a', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, flexShrink: 0, padding: '2px 4px' }}>✕</button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {notes.length === 0 && !showAdd && (
          <div style={{ textAlign: 'center', color: '#7a6a8a', marginTop: 60 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>💝</div>
            <p style={{ fontSize: 14, fontWeight: 600, color: '#f0eaf5', marginBottom: 8 }}>Le jar est vide</p>
            <p style={{ fontSize: 13 }}>Écris un mot doux pour ton/ta partenaire.</p>
            <p style={{ fontSize: 12, marginTop: 4 }}>Il/elle pourra l'ouvrir quand il/elle en a besoin 🌸</p>
          </div>
        )}
      </div>
    </div>
  )
}
