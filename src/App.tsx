import { useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows, Stats } from '@react-three/drei'
import { io } from 'socket.io-client'
import Shapes from './components/Shapes'
import InteractionLayer from './components/InteractionLayer'
import UI from './components/UI'

const socket = io('http://localhost:5001')

function App() {
  const [handData, setHandData] = useState<any>(null)
  const [videoFrame, setVideoFrame] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    socket.on('connect', () => {
      console.log('Connected to Python WebSocket')
      setIsConnected(true)
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from Python WebSocket')
      setIsConnected(false)
    })

    socket.on('hand_data', (data) => {
      if (data && data.landmarks) {
        setHandData({
          landmarks: [data.landmarks],
          gesture: data.gesture || 'none'
        })
      }
    })

    socket.on('video_frame', (frame) => {
      if (frame) {
        setVideoFrame(frame)
      }
    })

    return () => {
      socket.off('connect')
      socket.off('hand_data')
      socket.off('video_frame')
    }
  }, [])
  
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <UI handData={handData} videoFrame={videoFrame} />
      <Canvas shadows dpr={[1, 2]}>
        <Stats />
        <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
        <OrbitControls makeDefault />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} castShadow intensity={1} />
        <spotLight position={[-10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
        <Shapes />
        <InteractionLayer handData={handData} />
        <Environment preset="city" />
        <ContactShadows position={[0, -2, 0]} opacity={0.4} scale={20} blur={2.5} far={4.5} />
      </Canvas>
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        color: 'white',
        background: 'rgba(0,0,0,0.5)',
        padding: '15px',
        borderRadius: '8px',
        pointerEvents: 'none',
        fontFamily: 'sans-serif'
      }}>
        <h1 style={{ margin: '0 0 10px 0', fontSize: '1.2rem' }}>Hand Shape Sandbox Pro</h1>
        <p style={{ margin: '5px 0' }}>
          Server: <span style={{color: isConnected ? '#44ff44' : '#ff4444'}}>{isConnected ? 'Connected' : 'Disconnected'}</span>
        </p>
        <p style={{ margin: '5px 0' }}>Hand: {handData?.landmarks && handData.landmarks.length > 0 ? <span style={{color: '#44ff44'}}>Detected</span> : 'Not detected'}</p>
        <div style={{ marginTop: '10px', fontSize: '0.9rem', opacity: 0.9 }}>
          <p>👌 <b>Pinch</b>: Grab / Create Trail</p>
          <p>✊ <b>Fist</b>: Clear All (Hold 1.5s)</p>
          <p>☝️ <b>Point</b>: Active Cursor</p>
          <p>✋ <b>Open</b>: Idle</p>
        </div>
      </div>
    </div>
  )
}

export default App
