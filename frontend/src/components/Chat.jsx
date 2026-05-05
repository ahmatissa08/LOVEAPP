import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { UPLOADS_URL } from '../lib/api'
import api from '../lib/api'

const EMOJIS = ['❤️','😍','🥺','😂','🔥','💕','😘','🌸','✨','🫶','😭','💀','🤣','🫠','💋','🥰','😤','🤭','😏','🎉']
const REACTIONS = ['❤️','😂','😮','😢','🔥','👍']

function timeStr(ts) {
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}
function dayStr(ts) {
  const d = new Date(ts), now = new Date()
  if (d.toDateString() === now.toDateString()) return "Aujourd'hui"
  const y = new Date(now); y.setDate(now.getDate() - 1)
  if (d.toDateString() === y.toDateString()) return 'Hier'
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export default function Chat({ socket, connected }) {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(null)
  const [showEmoji, setShowEmoji] = useState(false)
  const [replyTo, setReplyTo] = useState(null)      // { _id, senderName, text }
  const [hovered, setHovered] = useState(null)       // msgId hovered
  const [reactionPicker, setReactionPicker] = useState(null) // msgId
  const bottomRef = useRef(null)
  const typingTimer = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    api.get('/messages').then(r => setMessages(r.data)).catch(console.error)
  }, [])

  useEffect(() => {
    if (!socket) return
    const onMsg = msg => {
      setMessages(p => [...p, msg])
      // Mark as read immediately if visible
      if (msg.senderId !== user?.id) socket.emit('mark_read', [msg._id])
    }
    const onTyping = ({ name, isTyping }) => setTyping(isTyping ? name : null)
    const onRead = ({ msgId, userId: uid }) => {
      if (uid !== user?.id) {
        setMessages(p => p.map(m => m._id === msgId ? { ...m, readBy: [...(m.readBy || []), uid] } : m))
      }
    }
    const onReaction = ({ msgId, reactions }) => {
      setMessages(p => p.map(m => m._id === msgId ? { ...m, reactions } : m))
    }
    socket.on('new_message', onMsg)
    socket.on('user_typing', onTyping)
    socket.on('message_read', onRead)
    socket.on('reaction_updated', onReaction)
    return () => {
      socket.off('new_message', onMsg)
      socket.off('user_typing', onTyping)
      socket.off('message_read', onRead)
      socket.off('reaction_updated', onReaction)
    }
  }, [socket, user])

  // Mark all unread on load
  useEffect(() => {
    if (!socket || !messages.length) return
    const unread = messages.filter(m => m.senderId !== user?.id && !m.readBy?.includes(user?.id)).map(m => m._id)
    if (unread.length) socket.emit('mark_read', unread)
  }, [messages.length, socket])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, typing])

  const send = useCallback(() => {
    const t = text.trim()
    if (!t || !socket || !connected) return
    socket.emit('send_message', {
      text: t, type: 'text',
      replyTo: replyTo ? { id: replyTo._id, senderName: replyTo.senderName, text: replyTo.text } : null
    })
    socket.emit('typing', false)
    setText('')
    setReplyTo(null)
    inputRef.current?.focus()
  }, [text, socket, connected, replyTo])

  const handleKey = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }
  const handleInput = e => {
    setText(e.target.value)
    if (!socket) return
    socket.emit('typing', true)
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => socket.emit('typing', false), 2000)
  }

  const react = (msgId, emoji) => {
    if (!socket) return
    socket.emit('react_message', { msgId, emoji })
    setReactionPicker(null)
  }

  // Group by day
  const groups = []
  let lastDay = null
  messages.forEach(msg => {
    const day = dayStr(msg.createdAt)
    if (day !== lastDay) { groups.push({ type: 'day', label: day, key: `d-${msg.createdAt}` }); lastDay = day }
    groups.push({ type: 'msg', msg, key: msg._id || msg.createdAt })
  })

  const s = {
    bubble: (isMe) => ({
      padding: '9px 14px', borderRadius: 18, fontSize: 14, lineHeight: 1.5, wordBreak: 'break-word',
      borderBottomRightRadius: isMe ? 4 : 18, borderBottomLeftRadius: isMe ? 18 : 4,
      background: isMe ? 'linear-gradient(135deg,#5a2060,#3a1f4a)' : '#1a1a24',
      border: isMe ? 'none' : '1px solid #222230',
      maxWidth: '65%', position: 'relative',
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }} onClick={() => setReactionPicker(null)}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid #1e1e2a' }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Messages</div>
        <div style={{ fontSize: 12, color: '#7a6a8a' }}>
          {typing ? `✍️ ${typing} écrit…` : connected ? '● En ligne' : '● Hors ligne'}
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', color: '#7a6a8a', marginTop: 60 }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>💌</div>
            <p style={{ fontSize: 13 }}>Commencez à vous écrire !</p>
          </div>
        )}

        {groups.map(g => {
          if (g.type === 'day') return (
            <div key={g.key} style={{ textAlign: 'center', fontSize: 11, color: '#7a6a8a', padding: '12px 0', position: 'relative' }}>
              <span style={{ background: '#0c0c0e', padding: '0 12px' }}>{g.label}</span>
              <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: '#1e1e2a', zIndex: -1 }} />
            </div>
          )

          const { msg } = g
          const isMe = msg.senderId === user?.id
          const isRead = msg.readBy?.some(id => id !== user?.id)
          const msgReactions = Object.entries(msg.reactions || {}).filter(([, uids]) => uids.length > 0)

          return (
            <div key={g.key}
              style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: msgReactions.length ? 14 : 2, position: 'relative' }}
              onMouseEnter={() => setHovered(msg._id)}
              onMouseLeave={() => { setHovered(null) }}>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', maxWidth: '70%' }}>

                {/* Reply preview */}
                {msg.replyTo && (
                  <div style={{ fontSize: 11, color: '#7a6a8a', background: '#111116', borderLeft: '2px solid #e8507a', padding: '4px 8px', borderRadius: 6, marginBottom: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    ↩ {msg.replyTo.senderName}: {msg.replyTo.text}
                  </div>
                )}

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 6, flexDirection: isMe ? 'row-reverse' : 'row' }}>
                  {/* Bubble */}
                  <div style={s.bubble(isMe)}>{msg.text}</div>

                  {/* Hover actions */}
                  {hovered === msg._id && (
                    <div style={{ display: 'flex', gap: 4, flexDirection: isMe ? 'row-reverse' : 'row' }}>
                      <button onClick={(e) => { e.stopPropagation(); setReactionPicker(reactionPicker === msg._id ? null : msg._id) }}
                        style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid #2a2040', background: '#1a1a24', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        😊
                      </button>
                      <button onClick={() => setReplyTo(msg)}
                        style={{ width: 28, height: 28, borderRadius: '50%', border: '1px solid #2a2040', background: '#1a1a24', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9a8aaa' }}>
                        ↩
                      </button>
                    </div>
                  )}

                  {/* Reaction picker */}
                  {reactionPicker === msg._id && (
                    <div onClick={e => e.stopPropagation()}
                      style={{ position: 'absolute', [isMe ? 'right' : 'left']: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: 8, marginRight: 8, background: '#1a1625', border: '1px solid #2a2040', borderRadius: 24, padding: '6px 10px', display: 'flex', gap: 6, zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.4)', whiteSpace: 'nowrap' }}>
                      {REACTIONS.map(emoji => (
                        <button key={emoji} onClick={() => react(msg._id, emoji)}
                          style={{ fontSize: 20, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 3px', borderRadius: 6, transition: 'transform .15s' }}
                          onMouseOver={e => e.currentTarget.style.transform = 'scale(1.3)'}
                          onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reactions bubbles */}
                {msgReactions.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                    {msgReactions.map(([emoji, uids]) => (
                      <button key={emoji} onClick={() => react(msg._id, emoji)}
                        style={{ display: 'flex', alignItems: 'center', gap: 3, background: uids.includes(user?.id) ? 'rgba(232,80,122,0.15)' : '#1a1a24', border: uids.includes(user?.id) ? '1px solid rgba(232,80,122,0.4)' : '1px solid #222230', borderRadius: 12, padding: '2px 8px', cursor: 'pointer', fontSize: 13 }}>
                        {emoji} <span style={{ fontSize: 11, color: '#9a8aaa' }}>{uids.length}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Time + read status */}
                <div style={{ fontSize: 10, color: '#7a6a8a', marginTop: 3, display: 'flex', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: 4 }}>
                  {timeStr(msg.createdAt)}
                  {isMe && <span style={{ color: isRead ? '#e8507a' : '#4a4a5a', fontSize: 11 }}>{isRead ? '✓✓' : '✓'}</span>}
                </div>
              </div>
            </div>
          )
        })}

        {typing && (
          <div style={{ display: 'flex' }}>
            <div style={{ background: '#1a1a24', border: '1px solid #222230', borderRadius: 18, borderBottomLeftRadius: 4, padding: '10px 14px', display: 'flex', gap: 4 }}>
              {[0, 1, 2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#7a6a8a', animation: `typingBounce 1.4s ${i * .2}s infinite` }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Reply banner */}
      {replyTo && (
        <div style={{ margin: '0 16px 6px', padding: '8px 12px', background: '#111116', border: '1px solid #1e1e2a', borderLeft: '3px solid #e8507a', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#9a8aaa' }}>
            ↩ <strong style={{ color: '#e8507a' }}>{replyTo.senderName}</strong>: {replyTo.text}
          </div>
          <button onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', color: '#7a6a8a', cursor: 'pointer', fontSize: 14, marginLeft: 8 }}>✕</button>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <div style={{ margin: '0 16px 8px', padding: 12, background: '#111116', border: '1px solid #1e1e2a', borderRadius: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {EMOJIS.map(e => (
            <button key={e} onClick={() => setText(t => t + e)}
              style={{ fontSize: 20, background: 'none', border: 'none', cursor: 'pointer', padding: 4, borderRadius: 6 }}
              onMouseOver={e2 => e2.currentTarget.style.transform = 'scale(1.3)'}
              onMouseOut={e2 => e2.currentTarget.style.transform = 'scale(1)'}>
              {e}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #1e1e2a', display: 'flex', gap: 10, alignItems: 'flex-end' }}>
        <button onClick={() => setShowEmoji(s => !s)}
          style={{ fontSize: 20, background: showEmoji ? 'rgba(232,80,122,0.1)' : 'none', border: 'none', cursor: 'pointer', padding: 8, borderRadius: 10, flexShrink: 0 }}>
          😊
        </button>
        <textarea ref={inputRef} value={text} onChange={handleInput} onKeyDown={handleKey}
          placeholder={connected ? 'Écrire un message…' : 'Connexion en cours…'}
          disabled={!connected} rows={1}
          style={{ flex: 1, background: '#111116', border: '1px solid #222230', borderRadius: 12, padding: '10px 14px', color: '#f0eaf5', fontSize: 14, resize: 'none', outline: 'none', fontFamily: 'inherit', minHeight: 42, maxHeight: 120, transition: 'border-color .2s' }}
          onFocus={e => e.target.style.borderColor = '#e8507a'}
          onBlur={e => e.target.style.borderColor = '#222230'}
          onInput={e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px' }}
        />
        <button onClick={send} disabled={!text.trim() || !connected}
          style={{ width: 42, height: 42, borderRadius: '50%', border: 'none', cursor: 'pointer', fontSize: 16, color: '#fff', flexShrink: 0, transition: 'all .2s',
            background: text.trim() && connected ? 'linear-gradient(135deg,#e8507a,#c44fd4)' : '#1e1e2a',
            boxShadow: text.trim() && connected ? '0 4px 16px rgba(232,80,122,0.35)' : 'none' }}>
          ➤
        </button>
      </div>
    </div>
  )
}
