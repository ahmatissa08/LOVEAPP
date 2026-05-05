import { useEffect, useRef } from 'react'

export function useNotifications(socket, user) {
  const permRef = useRef(false)

  // Request permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(p => { permRef.current = p === 'granted' })
    } else {
      permRef.current = Notification.permission === 'granted'
    }
  }, [])

  // Listen for incoming notifications
  useEffect(() => {
    if (!socket) return
    const onPush = ({ from, title, body }) => {
      // Toast in-app (always)
      showToast(`${from}: ${body || title}`)
      // Browser notification if tab not focused
      if (permRef.current && document.hidden) {
        new Notification(`💕 ${from}`, { body: body || title, icon: '/favicon.ico' })
      }
    }
    socket.on('push_notification', onPush)
    return () => socket.off('push_notification', onPush)
  }, [socket])

  const sendNotification = (socket, title, body) => {
    if (socket) socket.emit('send_notification', { title, body })
  }

  return { sendNotification }
}

// Simple toast system
let toastContainer = null

function getContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div')
    toastContainer.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;'
    document.body.appendChild(toastContainer)
  }
  return toastContainer
}

export function showToast(message, duration = 3500) {
  const c = getContainer()
  const toast = document.createElement('div')
  toast.style.cssText = 'background:linear-gradient(135deg,#3a1f4a,#1a1625);border:1px solid rgba(232,80,122,0.3);color:#f0eaf5;padding:10px 18px;border-radius:20px;font-size:13px;font-family:DM Sans,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.4);animation:fadeSlideUp 0.3s ease;white-space:nowrap;max-width:300px;overflow:hidden;text-overflow:ellipsis;'
  toast.textContent = message
  c.appendChild(toast)
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300) }, duration)
}
