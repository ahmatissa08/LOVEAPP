import { useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { UPLOADS_URL } from '../lib/api'
import api from '../lib/api'

export default function Profile({ socket, partner }) {
  const { user, login } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [localAvatar, setLocalAvatar] = useState(user?.avatar || null)
  const fileRef = useRef(null)

  const saveProfile = async () => {
    setSaving(true)
    try {
      const { data } = await api.put('/profile', { name, bio })
      // Update local storage
      const updated = { ...user, name: data.name, bio: data.bio }
      localStorage.setItem('user', JSON.stringify(updated))
      if (socket) socket.emit('profile_updated', { userId: user.id, name: data.name, bio: data.bio, avatar: localAvatar })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch(e) { console.error(e) }
    setSaving(false)
  }

  const uploadAvatar = async (file) => {
    if (!file) return
    setAvatarUploading(true)
    try {
      const fd = new FormData()
      fd.append('avatar', file)
      const { data } = await api.post('/profile/avatar', fd)
      setLocalAvatar(data.avatar)
      const updated = { ...user, avatar: data.avatar }
      localStorage.setItem('user', JSON.stringify(updated))
      if (socket) socket.emit('profile_updated', { userId: user.id, name, bio, avatar: data.avatar })
    } catch(e) { console.error(e) }
    setAvatarUploading(false)
  }

  const avatarUrl = localAvatar ? `${UPLOADS_URL}${localAvatar}` : null

  const inp = {
    background: '#0c0c0e', border: '1px solid #1e1e2a', color: '#f0eaf5',
    borderRadius: 10, padding: '11px 14px', fontSize: 14, fontFamily: 'inherit',
    outline: 'none', width: '100%', transition: 'border-color .2s',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <div style={{ padding: '16px 24px', borderBottom: '1px solid #1e1e2a' }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Mon profil</div>
        <div style={{ fontSize: 12, color: '#7a6a8a' }}>Modifiez vos informations</div>
      </div>

      <div style={{ padding: 24, maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 28 }}>

        {/* Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => fileRef.current?.click()}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="avatar"
                style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '3px solid #2a2040' }}
                onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex' }} />
            ) : null}
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg,#e8507a,#c44fd4)', display: avatarUrl ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, color: '#fff', border: '3px solid #2a2040' }}>
              {name?.[0]?.toUpperCase()}
            </div>
            {/* Overlay */}
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity .2s', fontSize: 20 }}
              onMouseOver={e => e.currentTarget.style.opacity = '1'}
              onMouseOut={e => e.currentTarget.style.opacity = '0'}>
              {avatarUploading ? '⏳' : '📷'}
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => uploadAvatar(e.target.files[0])} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: '#7a6a8a', marginTop: 2 }}>{user?.email}</div>
            <button onClick={() => fileRef.current?.click()}
              style={{ marginTop: 8, fontSize: 12, padding: '5px 12px', borderRadius: 7, border: '1px solid #2a2040', background: 'transparent', color: '#9a8aaa', cursor: 'pointer', fontFamily: 'inherit' }}>
              {avatarUploading ? '⏳ Upload…' : '📷 Changer la photo'}
            </button>
          </div>
        </div>

        {/* Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 6 }}>Prénom</div>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Ton prénom" style={inp}
              onFocus={e => e.target.style.borderColor = '#e8507a'}
              onBlur={e => e.target.style.borderColor = '#1e1e2a'} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 6 }}>Bio</div>
            <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Quelques mots sur toi… 🌸" rows={3}
              style={{ ...inp, resize: 'none', lineHeight: 1.6 }}
              onFocus={e => e.target.style.borderColor = '#e8507a'}
              onBlur={e => e.target.style.borderColor = '#1e1e2a'} />
          </div>
          <button onClick={saveProfile} disabled={saving}
            style={{ padding: '12px 0', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 14, color: '#fff', background: 'linear-gradient(135deg,#e8507a,#c44fd4)', opacity: saving ? 0.7 : 1 }}>
            {saved ? '✓ Sauvegardé !' : saving ? '⏳ Sauvegarde…' : 'Sauvegarder'}
          </button>
        </div>

        {/* Partner card */}
        {partner && (
          <div style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 11, color: '#7a6a8a', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 12 }}>Votre partenaire</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg,#c44fd4,#7050d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: 20, flexShrink: 0 }}>
                {partner.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{partner.name}</div>
                <div style={{ fontSize: 12, color: '#4ade80', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', display: 'inline-block' }} />
                  En ligne maintenant
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Account info */}
        <div style={{ background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, padding: '0 16px' }}>
          {[
            ['Email', user?.email],
            ['Membre depuis', new Date(parseInt(user?.id?.substring(0,8), 16) * 1000).toLocaleDateString('fr-FR') || '—'],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 0', borderBottom: '1px solid #1e1e2a' }}>
              <span style={{ fontSize: 13, color: '#9a8aaa' }}>{label}</span>
              <span style={{ fontSize: 13 }}>{value}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 0' }}>
            <span style={{ fontSize: 13, color: '#9a8aaa' }}>Version</span>
            <span style={{ fontSize: 13, color: '#7a6a8a' }}>LoveApp v3.0</span>
          </div>
        </div>
      </div>
    </div>
  )
}
