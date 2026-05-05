import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const inp = {
  width: '100%', padding: '11px 14px', borderRadius: 10, fontSize: 14,
  background: '#111116', border: '1px solid #222230', color: '#f0eaf5',
  outline: 'none', fontFamily: 'inherit', transition: 'border-color .2s',
}

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const nav = useNavigate()

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault(); setErr(''); setLoading(true)
    try {
      if (mode === 'login') await login(form.email, form.password)
      else await register(form.name, form.email, form.password)
      nav('/')
    } catch (e) { setErr(e.response?.data?.error || 'Erreur') }
    finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#0c0c0e', padding:20 }}>
      <div style={{ width:'100%', maxWidth:380 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ fontSize:36, marginBottom:8 }}>💕</div>
          <h1 style={{ fontSize:24, fontWeight:700, color:'#fff', letterSpacing:'-0.5px' }}>LoveApp</h1>
          <p style={{ color:'#7a6a8a', fontSize:13, marginTop:4 }}>Votre espace privé</p>
        </div>

        <div style={{ background:'#111116', border:'1px solid #1e1e2a', borderRadius:16, padding:28 }}>
          {/* Tabs */}
          <div style={{ display:'flex', background:'#0c0c0e', borderRadius:10, padding:3, marginBottom:24 }}>
            {['login','register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setErr('') }}
                style={{ flex:1, padding:'9px 0', borderRadius:8, border:'none', cursor:'pointer', fontSize:13, fontWeight:500, fontFamily:'inherit',
                  background: mode === m ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : 'transparent',
                  color: mode === m ? '#fff' : '#7a6a8a', transition:'all .2s' }}>
                {m === 'login' ? 'Connexion' : 'Inscription'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {mode === 'register' && (
              <input value={form.name} onChange={set('name')} required placeholder="Ton prénom" style={inp}
                onFocus={e => e.target.style.borderColor='#e8507a'} onBlur={e => e.target.style.borderColor='#222230'} />
            )}
            <input type="email" value={form.email} onChange={set('email')} required placeholder="Email" style={inp}
              onFocus={e => e.target.style.borderColor='#e8507a'} onBlur={e => e.target.style.borderColor='#222230'} />
            <input type="password" value={form.password} onChange={set('password')} required placeholder="Mot de passe" style={inp}
              onFocus={e => e.target.style.borderColor='#e8507a'} onBlur={e => e.target.style.borderColor='#222230'} />

            {err && <div style={{ background:'rgba(232,80,122,0.1)', border:'1px solid rgba(232,80,122,0.2)', color:'#e8507a', borderRadius:8, padding:'10px 14px', fontSize:13 }}>{err}</div>}

            <button type="submit" disabled={loading}
              style={{ padding:'12px 0', borderRadius:10, border:'none', cursor:'pointer', fontFamily:'inherit', fontWeight:600, fontSize:14, color:'#fff',
                background:'linear-gradient(135deg,#e8507a,#c44fd4)', opacity: loading ? 0.7 : 1, marginTop:4 }}>
              {loading ? '⏳ Chargement…' : mode === 'login' ? 'Se connecter' : "Créer mon compte"}
            </button>
          </form>
        </div>
        <p style={{ textAlign:'center', color:'#7a6a8a', fontSize:12, marginTop:16 }}>
          Partagez cette URL avec votre partenaire pour vous connecter ensemble.
        </p>
      </div>
    </div>
  )
}
