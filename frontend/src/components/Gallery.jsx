import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { UPLOADS_URL } from '../lib/api'
import api from '../lib/api'

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'il y a quelques secondes'
  if (s < 3600) return `il y a ${Math.floor(s/60)} min`
  if (s < 86400) return `il y a ${Math.floor(s/3600)}h`
  return `il y a ${Math.floor(s/86400)}j`
}

export default function Gallery({ socket }) {
  const { user } = useAuth()
  const [photos, setPhotos] = useState([])
  const [uploading, setUploading] = useState(false)
  const [lightbox, setLightbox] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    api.get('/photos').then(r => setPhotos(r.data)).catch(console.error)
  }, [])

  useEffect(() => {
    if (!socket) return
    socket.on('new_photo', p => setPhotos(prev => [p, ...prev]))
    socket.on('photo_removed', id => setPhotos(prev => prev.filter(p => p._id !== id)))
    return () => { socket.off('new_photo'); socket.off('photo_removed') }
  }, [socket])

  const upload = async (files) => {
    if (!files?.length) return
    setUploading(true)
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue
      try {
        const fd = new FormData()
        fd.append('photo', file)
        const { data } = await api.post('/photos', fd)
        setPhotos(prev => [data, ...prev])
        if (socket) socket.emit('photo_uploaded', data)
      } catch (e) { console.error(e) }
    }
    setUploading(false)
  }

  const del = async (photo) => {
    if (!confirm('Supprimer cette photo ?')) return
    try {
      await api.delete(`/photos/${photo._id}`)
      setPhotos(prev => prev.filter(p => p._id !== photo._id))
      if (socket) socket.emit('photo_deleted', photo._id)
      if (lightbox?._id === photo._id) setLightbox(null)
    } catch {}
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%' }}>
      {/* Header */}
      <div style={{ padding:'16px 24px', borderBottom:'1px solid #1e1e2a', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontWeight:700, fontSize:15 }}>Galerie partagée</div>
          <div style={{ fontSize:12, color:'#7a6a8a' }}>{photos.length} photo{photos.length !== 1 ? 's' : ''}</div>
        </div>
        <button onClick={() => fileRef.current?.click()}
          style={{ padding:'9px 18px', borderRadius:10, border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:13, fontWeight:600, color:'#fff', background:'linear-gradient(135deg,#e8507a,#c44fd4)' }}>
          + Ajouter
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple style={{ display:'none' }} onChange={e => upload(e.target.files)} />
      </div>

      {/* Drop zone + grid */}
      <div style={{ flex:1, overflowY:'auto', padding:16 }}
        onDrop={e => { e.preventDefault(); setDragOver(false); upload(e.dataTransfer.files) }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}>

        {/* Drop hint */}
        {dragOver && (
          <div style={{ position:'fixed', inset:0, background:'rgba(232,80,122,0.1)', border:'2px dashed #e8507a', borderRadius:16, zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, color:'#e8507a', pointerEvents:'none' }}>
            📸 Déposer les photos ici
          </div>
        )}

        {uploading && (
          <div style={{ textAlign:'center', padding:20, color:'#7a6a8a', fontSize:13 }}>⏳ Upload en cours…</div>
        )}

        {photos.length === 0 && !uploading ? (
          <div style={{ textAlign:'center', color:'#7a6a8a', fontSize:13, marginTop:60 }}>
            <div style={{ fontSize:36, marginBottom:12 }}>🌸</div>
            <p>Aucune photo encore</p>
            <p style={{ marginTop:6, fontSize:12 }}>Glissez-déposez ou cliquez sur + Ajouter</p>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(180px, 1fr))', gap:10 }}>
            {photos.map(photo => (
              <div key={photo._id}
                style={{ position:'relative', borderRadius:12, overflow:'hidden', aspectRatio:'1', background:'#111116', border:'1px solid #1e1e2a', cursor:'pointer', group:true }}
                onClick={() => setLightbox(photo)}>
                <img
                  src={`${UPLOADS_URL}${photo.url}`}
                  alt={photo.caption || 'photo'}
                  style={{ width:'100%', height:'100%', objectFit:'cover', display:'block', transition:'transform .2s' }}
                  onMouseOver={e => e.currentTarget.style.transform='scale(1.04)'}
                  onMouseOut={e => e.currentTarget.style.transform='scale(1)'}
                  onError={e => { e.currentTarget.style.display='none'; e.currentTarget.parentElement.querySelector('.fallback').style.display='flex' }}
                />
                <div className="fallback" style={{ display:'none', alignItems:'center', justifyContent:'center', height:'100%', fontSize:32 }}>🖼</div>

                {/* Info overlay */}
                <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)', opacity:0, transition:'opacity .2s', display:'flex', flexDirection:'column', justifyContent:'flex-end', padding:10 }}
                  onMouseOver={e => e.currentTarget.style.opacity='1'} onMouseOut={e => e.currentTarget.style.opacity='0'}>
                  <div style={{ fontSize:11, fontWeight:600, color:'#fff' }}>{photo.uploaderName}</div>
                  <div style={{ fontSize:10, color:'rgba(255,255,255,0.7)' }}>{timeAgo(photo.createdAt)}</div>
                </div>

                {/* Delete btn */}
                {photo.uploadedBy === user?.id && (
                  <button onClick={e => { e.stopPropagation(); del(photo) }}
                    style={{ position:'absolute', top:6, right:6, width:24, height:24, borderRadius:'50%', background:'rgba(232,80,122,0.9)', border:'none', color:'#fff', fontSize:11, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.92)', backdropFilter:'blur(16px)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
          <button onClick={() => setLightbox(null)}
            style={{ position:'absolute', top:20, right:20, width:38, height:38, borderRadius:'50%', background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', fontSize:18, cursor:'pointer' }}>✕</button>
          <div onClick={e => e.stopPropagation()} style={{ maxWidth:700, width:'100%' }}>
            <img src={`${UPLOADS_URL}${lightbox.url}`} alt="" style={{ width:'100%', maxHeight:'75vh', objectFit:'contain', borderRadius:16, display:'block' }}/>
            <div style={{ textAlign:'center', marginTop:14 }}>
              <div style={{ fontWeight:600, fontSize:14 }}>{lightbox.uploaderName}</div>
              {lightbox.caption && <div style={{ color:'#7a6a8a', fontSize:13, marginTop:4 }}>{lightbox.caption}</div>}
              <div style={{ color:'#7a6a8a', fontSize:12, marginTop:4 }}>{timeAgo(lightbox.createdAt)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
