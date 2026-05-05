import { useState, useEffect } from 'react'
import api from '../lib/api'

function pad(n) { return String(n).padStart(2, '0') }

function getTimeSince(startDate) {
  const diff = Date.now() - new Date(startDate).getTime()
  if (diff < 0) return null
  const totalSec = Math.floor(diff / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  return { days, hours, mins, secs }
}

export default function CoupleBar({ partner }) {
  const [startDate, setStartDate] = useState(null)
  const [input, setInput] = useState('')
  const [editing, setEditing] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    api.get('/couple').then(r => {
      if (r.data?.startDate) setStartDate(r.data.startDate)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const save = async () => {
    if (!input) return
    await api.post('/couple/start', { startDate: input })
    setStartDate(input)
    setEditing(false)
  }

  const t = startDate ? getTimeSince(startDate) : null

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(232,80,122,0.08), rgba(196,79,212,0.06))',
      border: '1px solid rgba(232,80,122,0.15)',
      borderRadius: 14, padding: '14px 20px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 22 }}>💑</span>
        <div>
          <div style={{ fontSize: 11, color: '#c44fd4', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            Ensemble depuis
          </div>
          {t ? (
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              {[
                { val: t.days, lbl: 'jours' },
                { val: pad(t.hours), lbl: 'heures' },
                { val: pad(t.mins), lbl: 'min' },
                { val: pad(t.secs), lbl: 'sec' },
              ].map(({ val, lbl }) => (
                <div key={lbl} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#f0eaf5', fontVariantNumeric: 'tabular-nums', minWidth: 32 }}>{val}</div>
                  <div style={{ fontSize: 10, color: '#7a6a8a' }}>{lbl}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: '#7a6a8a', marginTop: 2 }}>
              {editing ? null : <span onClick={() => setEditing(true)} style={{ cursor: 'pointer', color: '#e8507a', textDecoration: 'underline' }}>Définir la date du début ❤️</span>}
            </div>
          )}
        </div>
      </div>

      {editing && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="date" value={input} onChange={e => setInput(e.target.value)}
            style={{ background: '#111116', border: '1px solid #2a2040', color: '#f0eaf5', borderRadius: 8, padding: '7px 10px', fontSize: 13, fontFamily: 'inherit', outline: 'none' }} />
          <button onClick={save} style={{ padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13, background: 'linear-gradient(135deg,#e8507a,#c44fd4)', color: '#fff' }}>OK</button>
          <button onClick={() => setEditing(false)} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #2a2040', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, background: 'transparent', color: '#7a6a8a' }}>✕</button>
        </div>
      )}

      {t && !editing && (
        <button onClick={() => setEditing(true)} style={{ fontSize: 11, color: '#7a6a8a', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
          Modifier
        </button>
      )}
    </div>
  )
}
