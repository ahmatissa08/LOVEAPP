import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'

const EVENT_TYPES = [
  { id: 'anniversary', label: 'Anniversaire', icon: '🎂', color: '#e8507a' },
  { id: 'date', label: 'Rendez-vous', icon: '💑', color: '#c44fd4' },
  { id: 'travel', label: 'Voyage', icon: '✈️', color: '#5080d4' },
  { id: 'special', label: 'Moment spécial', icon: '⭐', color: '#f0c060' },
  { id: 'reminder', label: 'Rappel', icon: '🔔', color: '#50c4a4' },
]

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
const DAYS_SHORT = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function daysUntil(dateStr) {
  const today = new Date(); today.setHours(0,0,0,0)
  const target = new Date(dateStr + 'T00:00:00')
  const diff = Math.ceil((target - today) / 86400000)
  if (diff === 0) return '🎉 Aujourd\'hui !'
  if (diff === 1) return 'Demain !'
  if (diff < 0) {
    // Check if recurring (same day this year or next)
    const nextYear = new Date(target); nextYear.setFullYear(today.getFullYear())
    if (nextYear < today) nextYear.setFullYear(today.getFullYear() + 1)
    const d2 = Math.ceil((nextYear - today) / 86400000)
    return `Dans ${d2}j`
  }
  return `Dans ${diff}j`
}

export default function Calendar({ socket }) {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [now, setNow] = useState(new Date())
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ title: '', date: '', type: 'anniversary', note: '', recurring: false })
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState('list') // list | calendar

  // Calendar nav
  const [calYear, setCalYear] = useState(new Date().getFullYear())
  const [calMonth, setCalMonth] = useState(new Date().getMonth())

  useEffect(() => {
    api.get('/couple/calendar').then(r => setEvents(r.data)).catch(console.error)
  }, [])

  useEffect(() => {
    if (!socket) return
    socket.on('calendar_event_added', e => setEvents(p => [...p, e].sort((a,b) => a.date.localeCompare(b.date))))
    socket.on('calendar_event_deleted', id => setEvents(p => p.filter(e => e._id !== id)))
    return () => { socket.off('calendar_event_added'); socket.off('calendar_event_deleted') }
  }, [socket])

  const addEvent = async () => {
    if (!form.title || !form.date) return
    setSaving(true)
    try {
      const { data } = await api.post('/couple/calendar', form)
      setEvents(p => [...p, data].sort((a,b) => a.date.localeCompare(b.date)))
      if (socket) socket.emit('calendar_add', data)
      setShowAdd(false)
      setForm({ title: '', date: '', type: 'anniversary', note: '', recurring: false })
    } catch(e) { console.error(e) }
    setSaving(false)
  }

  const del = async (event) => {
    if (!confirm(`Supprimer "${event.title}" ?`)) return
    await api.delete(`/couple/calendar/${event._id}`)
    setEvents(p => p.filter(e => e._id !== event._id))
    if (socket) socket.emit('calendar_delete', event._id)
  }

  // Sort: upcoming first, then past
  const today = new Date().toISOString().split('T')[0]
  const upcoming = events.filter(e => e.date >= today).slice(0, 20)
  const past = events.filter(e => e.date < today).slice(-5).reverse()

  // Calendar grid
  const firstDay = new Date(calYear, calMonth, 1)
  const lastDay = new Date(calYear, calMonth + 1, 0)
  const startDow = (firstDay.getDay() + 6) % 7 // Monday first
  const cells = []
  for (let i = 0; i < startDow; i++) cells.push(null)
  for (let d = 1; d <= lastDay.getDate(); d++) cells.push(d)

  const eventDates = new Set(events.map(e => e.date))
  const getEventsForDay = (d) => {
    const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
    return events.filter(e => e.date === dateStr)
  }

  const type = (id) => EVENT_TYPES.find(t => t.id === id) || EVENT_TYPES[0]
  const inp = { background: '#0c0c0e', border: '1px solid #1e1e2a', color: '#f0eaf5', borderRadius: 9, padding: '9px 12px', fontSize: 13, fontFamily: 'inherit', outline: 'none', width: '100%' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid #1e1e2a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>📅 Calendrier partagé</div>
          <div style={{ fontSize: 12, color: '#7a6a8a' }}>{events.length} événement{events.length !== 1 ? 's' : ''}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', background: '#0c0c0e', borderRadius: 9, padding: 3, gap: 2 }}>
            {['list', 'calendar'].map(v => (
              <button key={v} onClick={() => setView(v)}
                style={{ padding: '6px 12px', borderRadius: 7, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 500,
                  background: view === v ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : 'transparent',
                  color: view === v ? '#fff' : '#7a6a8a' }}>
                {v === 'list' ? '☰ Liste' : '▦ Mois'}
              </button>
            ))}
          </div>
          <button onClick={() => setShowAdd(s => !s)}
            style={{ padding: '7px 16px', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: '#fff', background: 'linear-gradient(135deg,#e8507a,#c44fd4)' }}>
            + Ajouter
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>

        {/* Add form */}
        {showAdd && (
          <div style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, padding: 18, marginBottom: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 14 }}>Nouvel événement</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))} placeholder="Titre de l'événement" style={inp} />
              <div style={{ display: 'flex', gap: 10 }}>
                <input type="date" value={form.date} onChange={e => setForm(f => ({...f, date: e.target.value}))} style={{ ...inp, flex: 1 }} />
                <select value={form.type} onChange={e => setForm(f => ({...f, type: e.target.value}))} style={{ ...inp, flex: 1 }}>
                  {EVENT_TYPES.map(t => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
                </select>
              </div>
              <input value={form.note} onChange={e => setForm(f => ({...f, note: e.target.value}))} placeholder="Note (optionnel)" style={inp} />
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#9a8aaa', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.recurring} onChange={e => setForm(f => ({...f, recurring: e.target.checked}))} />
                Récurrent (chaque année)
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={addEvent} disabled={saving || !form.title || !form.date}
                  style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13,
                    background: form.title && form.date ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : '#1e1e2a', color: '#fff' }}>
                  {saving ? '⏳ Sauvegarde…' : 'Ajouter ❤️'}
                </button>
                <button onClick={() => setShowAdd(false)}
                  style={{ padding: '10px 18px', borderRadius: 9, border: '1px solid #1e1e2a', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, background: 'transparent', color: '#7a6a8a' }}>
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LIST VIEW */}
        {view === 'list' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcoming.length === 0 && (
              <div style={{ textAlign: 'center', color: '#7a6a8a', fontSize: 13, padding: '40px 0' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>📅</div>
                <p>Aucun événement à venir</p>
                <p style={{ fontSize: 12, marginTop: 6 }}>Ajoutez votre anniversaire, vos rdv…</p>
              </div>
            )}
            {upcoming.map(event => {
              const t = type(event.type)
              return (
                <div key={event._id} style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#111116', border: '1px solid #1e1e2a', borderRadius: 12, padding: '12px 16px', position: 'relative' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: `${t.color}20`, border: `1px solid ${t.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
                    {t.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {event.title}
                      {event.recurring && <span style={{ marginLeft: 6, fontSize: 10, color: '#7a6a8a' }}>🔄</span>}
                    </div>
                    <div style={{ fontSize: 12, color: '#7a6a8a', marginTop: 2 }}>{formatDate(event.date)}</div>
                    {event.note && <div style={{ fontSize: 11, color: '#9a8aaa', marginTop: 2, fontStyle: 'italic' }}>{event.note}</div>}
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: event.date === today ? '#4ade80' : t.color }}>
                      {daysUntil(event.date)}
                    </div>
                    {event.createdBy === user?.id && (
                      <button onClick={() => del(event)} style={{ fontSize: 10, color: '#7a6a8a', background: 'none', border: 'none', cursor: 'pointer', marginTop: 4, padding: 0 }}>
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>
              )
            })}

            {past.length > 0 && (
              <>
                <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginTop: 12, marginBottom: 4 }}>Passés</div>
                {past.map(event => {
                  const t = type(event.type)
                  return (
                    <div key={event._id} style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#0c0c0e', border: '1px solid #1e1e2a', borderRadius: 12, padding: '10px 14px', opacity: 0.6 }}>
                      <div style={{ fontSize: 20 }}>{t.icon}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{event.title}</div>
                        <div style={{ fontSize: 11, color: '#7a6a8a' }}>{formatDate(event.date)}</div>
                      </div>
                      {event.createdBy === user?.id && (
                        <button onClick={() => del(event)} style={{ fontSize: 10, color: '#7a6a8a', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
                      )}
                    </div>
                  )
                })}
              </>
            )}
          </div>
        )}

        {/* CALENDAR VIEW */}
        {view === 'calendar' && (
          <div>
            {/* Nav */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <button onClick={() => { let m = calMonth - 1; let y = calYear; if (m < 0) { m = 11; y-- } setCalMonth(m); setCalYear(y) }}
                style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #1e1e2a', background: 'transparent', color: '#f0eaf5', cursor: 'pointer', fontSize: 16 }}>‹</button>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{MONTHS[calMonth]} {calYear}</div>
              <button onClick={() => { let m = calMonth + 1; let y = calYear; if (m > 11) { m = 0; y++ } setCalMonth(m); setCalYear(y) }}
                style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #1e1e2a', background: 'transparent', color: '#f0eaf5', cursor: 'pointer', fontSize: 16 }}>›</button>
            </div>
            {/* Day labels */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
              {DAYS_SHORT.map(d => <div key={d} style={{ textAlign: 'center', fontSize: 11, color: '#7a6a8a', padding: '4px 0' }}>{d}</div>)}
            </div>
            {/* Cells */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {cells.map((d, i) => {
                if (!d) return <div key={`e-${i}`} />
                const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
                const dayEvents = getEventsForDay(d)
                const isToday = dateStr === today
                return (
                  <div key={d} style={{
                    minHeight: 56, borderRadius: 9, border: isToday ? '1.5px solid #e8507a' : '1px solid #1e1e2a',
                    background: isToday ? 'rgba(232,80,122,0.08)' : '#111116', padding: '6px 4px', cursor: dayEvents.length ? 'pointer' : 'default',
                  }}>
                    <div style={{ textAlign: 'center', fontSize: 12, fontWeight: isToday ? 700 : 400, color: isToday ? '#e8507a' : '#f0eaf5', marginBottom: 4 }}>{d}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'center' }}>
                      {dayEvents.slice(0, 3).map((e, ei) => {
                        const t = type(e.type)
                        return <span key={ei} title={e.title} style={{ fontSize: 13 }}>{t.icon}</span>
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
            {/* Legend */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
              {EVENT_TYPES.map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#9a8aaa' }}>
                  <span>{t.icon}</span><span>{t.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
