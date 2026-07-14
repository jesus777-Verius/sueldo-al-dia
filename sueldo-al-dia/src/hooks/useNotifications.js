import { useState, useEffect, useRef } from 'react'
import api from '../services/api'

/**
 * Hook personalizado para gestionar notificaciones en tiempo real
 * Usa polling para verificar nuevas solicitudes pendientes cada X segundos
 */
function useNotifications({ enabled = true, interval = 10000, role = null }) {
  const [pendingCount, setPendingCount] = useState(0)
  const [lastCheck, setLastCheck] = useState(Date.now())
  const [hasNewNotifications, setHasNewNotifications] = useState(false)
  const previousCountRef = useRef(0)
  const intervalRef = useRef(null)
  const audioRef = useRef(null)

  // Inicializar audio para notificaciones
  useEffect(() => {
    // Crear un audio simple usando Web Audio API
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      const audioContext = new AudioContext()
      audioRef.current = audioContext
    } catch (e) {
      console.warn('Audio no disponible:', e)
    }
    
    return () => {
      if (audioRef.current && audioRef.current.close) {
        audioRef.current.close()
      }
    }
  }, [])

  // Función para reproducir sonido de notificación
  const playNotificationSound = () => {
    if (!audioRef.current) return
    
    try {
      const context = audioRef.current
      const oscillator = context.createOscillator()
      const gainNode = context.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(context.destination)
      
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0.3, context.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.5)
      
      oscillator.start(context.currentTime)
      oscillator.stop(context.currentTime + 0.5)
    } catch (e) {
      console.warn('No se pudo reproducir el sonido:', e)
    }
  }

  // Función para verificar nuevas solicitudes
  const checkForNewTransactions = async () => {
    if (!enabled || role !== 'operador') return

    try {
      const res = await api.get('/transactions/pending')
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || [])
      const count = Array.isArray(data) ? data.length : 0
      
      // Si hay más solicitudes que antes, reproducir sonido
      if (count > previousCountRef.current) {
        setHasNewNotifications(true)
        playNotificationSound()
        
        // Mostrar notificación del navegador si tiene permiso
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Nueva solicitud de adelanto', {
            body: `Tienes ${count} solicitud(es) pendiente(s)`,
            icon: '/pwa-192.png',
            badge: '/pwa-192.png',
            tag: 'new-transaction',
            requireInteraction: false
          })
        }
      }
      
      previousCountRef.current = count
      setPendingCount(count)
      setLastCheck(Date.now())
    } catch (err) {
      console.error('Error al verificar notificaciones:', err)
    }
  }

  // Configurar polling
  useEffect(() => {
    if (!enabled || role !== 'operador') return

    // Verificar inmediatamente al montar
    checkForNewTransactions()

    // Configurar intervalo
    intervalRef.current = setInterval(checkForNewTransactions, interval)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [enabled, interval, role])

  // Función para marcar notificaciones como leídas
  const markAsRead = () => {
    setHasNewNotifications(false)
  }

  // Función para solicitar permiso de notificaciones del navegador
  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    }
    return Notification.permission === 'granted'
  }

  // Función para refrescar manualmente
  const refresh = () => {
    checkForNewTransactions()
  }

  return {
    pendingCount,
    hasNewNotifications,
    lastCheck,
    markAsRead,
    requestNotificationPermission,
    refresh
  }
}

export default useNotifications
