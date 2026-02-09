import { useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'

const UI = ({ handData, videoFrame }: { handData: any, videoFrame: string | null }) => {
  const addShape = useStore((state) => state.addShape)
  const isCreateMode = useStore((state) => state.isCreateMode)
  const setCreateMode = useStore((state) => state.setCreateMode)
  const clearShapes = useStore((state) => state.clearShapes)
  const buttonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({})
  const hoverTimers = useRef<{ [key: string]: number }>({})

  const spawnShape = (type: 'box' | 'sphere' | 'torus' | 'cylinder' | 'icosahedron' | 'octahedron' | 'dodecahedron' | 'cone') => {
    const colors = ['#ff4444', '#44ff44', '#4444ff', '#ffff44', '#ff44ff', '#44ffff', '#ff8800', '#8800ff']
    const color = colors[Math.floor(Math.random() * colors.length)]
    addShape({
      id: Math.random().toString(36).substr(2, 9),
      type,
      position: [(Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2],
      color,
      scale: 0.5 + Math.random() * 0.5
    })
  }

  useEffect(() => {
    if (!handData?.landmarks?.[0]) return

    const hand1 = handData.landmarks[0]
    if (!hand1 || !hand1[8]) return

    const indexTip = hand1[8]
    // Convert normalized hand coordinates to screen coordinates
    const x = indexTip.x * window.innerWidth
    const y = indexTip.y * window.innerHeight

    Object.entries(buttonRefs.current).forEach(([key, btn]) => {
      if (!btn) return
      const rect = btn.getBoundingClientRect()
      const isHovering = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom

      if (isHovering) {
        if (!hoverTimers.current[key]) {
          hoverTimers.current[key] = Date.now()
          btn.style.transform = 'scale(1.1)'
          btn.style.boxShadow = '0 0 15px rgba(255,255,255,0.8)'
        } else if (Date.now() - hoverTimers.current[key] > 1000) {
          // Trigger click after 1 second hover
          btn.click()
          hoverTimers.current[key] = Date.now() + 1000 // Cool down
        }
        // Visual progress (simple)
        const progress = Math.min((Date.now() - hoverTimers.current[key]) / 1000, 1)
        btn.style.background = `linear-gradient(90deg, #44ff44 ${progress * 100}%, white ${progress * 100}%)`
      } else {
        hoverTimers.current[key] = 0
        btn.style.transform = 'scale(1)'
        btn.style.boxShadow = 'none'
        btn.style.background = (key === 'create' && isCreateMode) ? '#ff4444' : 
                               (key === 'clear') ? '#333' : 'white'
      }
    })
  }, [handData, isCreateMode])

  const renderButton = (label: string, onClick: () => void, key: string, style: any = {}) => (
    <button 
      ref={(el) => { buttonRefs.current[key] = el }}
      onClick={onClick} 
      style={{...btnStyle, ...style}}
    >
      {label}
    </button>
  )

  return (
    <>
      {/* Integrated Video Window */}
      {videoFrame && (
        <div style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          width: '240px',
          height: '180px',
          border: '2px solid rgba(255,255,255,0.3)',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          zIndex: 100,
          background: '#000'
        }}>
          <img 
            src={videoFrame} 
            alt="Hand Tracking" 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
          />
          <div style={{
            position: 'absolute',
            bottom: '8px',
            left: '8px',
            background: 'rgba(0,0,0,0.6)',
            color: '#44ff44',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '10px',
            fontFamily: 'monospace'
          }}>
            PYTHON BACKEND ACTIVE
          </div>
        </div>
      )}

      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '10px',
        zIndex: 20
      }}>
      {renderButton('Cube', () => spawnShape('box'), 'box')}
      {renderButton('Sphere', () => spawnShape('sphere'), 'sphere')}
      {renderButton('Torus', () => spawnShape('torus'), 'torus')}
      {renderButton('Cylinder', () => spawnShape('cylinder'), 'cylinder')}
      {renderButton('Icosa', () => spawnShape('icosahedron'), 'icosa')}
      {renderButton('Octa', () => spawnShape('octahedron'), 'octa')}
      {renderButton('Dodeca', () => spawnShape('dodecahedron'), 'dodeca')}
      {renderButton('Cone', () => spawnShape('cone'), 'cone')}
      {renderButton(
        isCreateMode ? 'Stop Creating' : 'Start Creating (Trail)', 
        () => setCreateMode(!isCreateMode), 
        'create', 
        { gridColumn: 'span 2', background: isCreateMode ? '#ff4444' : '#44ff44', color: 'white' }
      )}
      {renderButton('Clear All', clearShapes, 'clear', { gridColumn: 'span 2', background: '#333', color: 'white' })}
      </div>
    </>
  )
}

const btnStyle: React.CSSProperties = {
  transition: 'all 0.2s ease',
  padding: '10px 15px',
  background: 'white',
  border: 'none',
  borderRadius: '5px',
  cursor: 'pointer',
  fontWeight: 'bold',
  color: '#333'
}

export default UI
