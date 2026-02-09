import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface HandMeshProps {
  landmarks: any[] | null
  viewport: { width: number, height: number }
  gesture: string
}

const HandMesh = ({ landmarks, viewport, gesture }: HandMeshProps) => {
  const groupRef = useRef<THREE.Group>(null)
  const pointsRef = useRef<(THREE.Mesh | null)[]>([])
  const smoothedLandmarks = useRef<any[]>([])

  const getGestureColor = () => {
    switch (gesture) {
      case 'pinch': return '#ff00ff' // Magenta for pinch
      case 'fist': return '#ff0000'  // Red for fist (warning/delete)
      case 'point': return '#00ffff' // Cyan for point
      case 'open': return '#00ff00'  // Green for open
      default: return '#ffffff'      // White for none
    }
  }

  const color = getGestureColor()

  useFrame(() => {
    if (!landmarks || !groupRef.current) {
      if (groupRef.current) groupRef.current.visible = false
      return
    }

    groupRef.current.visible = true

    // Initialize smoothed landmarks if empty
    if (smoothedLandmarks.current.length === 0) {
      smoothedLandmarks.current = landmarks.map(l => ({ ...l }))
    }

    landmarks.forEach((landmark, i) => {
      const mesh = pointsRef.current[i]
      if (mesh && landmark) {
        // Simple Low-pass Filter for landmarks
        smoothedLandmarks.current[i].x += (landmark.x - smoothedLandmarks.current[i].x) * 0.3
        smoothedLandmarks.current[i].y += (landmark.y - smoothedLandmarks.current[i].y) * 0.3
        smoothedLandmarks.current[i].z += (landmark.z - smoothedLandmarks.current[i].z) * 0.3

        const sLandmark = smoothedLandmarks.current[i]
        
        // Mirror X because video is mirrored
        const x = (sLandmark.x - 0.5) * viewport.width
        const y = (0.5 - sLandmark.y) * viewport.height
        const z = (sLandmark.z) * -15 + 3 // Matching InteractionLayer depth
        mesh.position.set(x, y, z)
      }
    })
  })

  return (
    <group ref={groupRef}>
      {Array.from({ length: 21 }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => (pointsRef.current[i] = el)}
        >
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial 
            color={color} 
            emissive={color}
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}
    </group>
  )
}

export default HandMesh
