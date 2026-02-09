import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../store/useStore'
import HandMesh from './HandMesh'

interface InteractionLayerProps {
  handData: any
}

const InteractionLayer = ({ handData }: InteractionLayerProps) => {
  const { viewport } = useThree()
  const grabbedId = useRef<string | null>(null)
  const currentPos = useRef<[number, number, number]>([0, 0, 0])
  const updateShapePosition = useStore((state) => state.updateShapePosition)
  const setHoveredId = useStore((state) => state.setHoveredId)
  const hoveredId = useStore((state) => state.hoveredId)
  const addShape = useStore((state) => state.addShape)
  const isCreateMode = useStore((state) => state.isCreateMode)
  const shapes = useStore((state) => state.shapes)
  const lastCreateTime = useRef(0)
  const lastFistTime = useRef(0)
  const [gesture, setGesture] = useState('none')

  const checkGesture = (landmarks: any) => {
    if (!landmarks) return 'none'
    // 0: Wrist, 4: Thumb Tip, 8: Index Tip, 12: Middle Tip, 16: Ring Tip, 20: Pinky Tip
    const wrist = landmarks[0]
    if (!wrist) return 'none'
    
    const fingerTips = [8, 12, 16, 20]
    const fingerBases = [5, 9, 13, 17]
    
    // Check if fingers are extended (tip further from wrist than base)
    const extendedFingers = fingerTips.map((tipIdx, i) => {
      const tip = landmarks[tipIdx]
      const base = landmarks[fingerBases[i]]
      const distTip = Math.sqrt(Math.pow(tip.x - wrist.x, 2) + Math.pow(tip.y - wrist.y, 2))
      const distBase = Math.sqrt(Math.pow(base.x - wrist.x, 2) + Math.pow(base.y - wrist.y, 2))
      return distTip > distBase
    })

    const thumbTip = landmarks[4]
    const thumbBase = landmarks[2]
    const thumbExtended = Math.sqrt(Math.pow(thumbTip.x - wrist.x, 2) + Math.pow(thumbTip.y - wrist.y, 2)) > 
                         Math.sqrt(Math.pow(thumbBase.x - wrist.x, 2) + Math.pow(thumbBase.y - wrist.y, 2))

    const numExtended = extendedFingers.filter(Boolean).length + (thumbExtended ? 1 : 0)

    // Fist: No fingers extended
    if (numExtended === 0) return 'fist'
    
    // Point: Only index extended
    if (numExtended === 1 && extendedFingers[0]) return 'point'

    // Pinch check (already handled in frame loop but can be part of this)
    const indexTip = landmarks[8]
    const tTip = landmarks[4]
    const dist = Math.sqrt(
      Math.pow(indexTip.x - tTip.x, 2) +
      Math.pow(indexTip.y - tTip.y, 2) +
      Math.pow(indexTip.z - tTip.z, 2)
    )
    if (dist < 0.05) return 'pinch'

    // Open Hand: Most fingers extended
    if (numExtended >= 4) return 'open'

    return 'none'
  }

  useFrame((state) => {
    if (!handData || !handData.landmarks || !handData.landmarks[0]) {
      if (gesture !== 'none') setGesture('none')
      return
    }

    // Handle multiple hands
    const hand1 = handData.landmarks[0]
    const hand2 = handData.landmarks[1] || null

    // Use the gesture provided by Python if available, otherwise check locally
    const currentGesture = (handData && handData.gesture) || checkGesture(hand1)
    if (currentGesture !== gesture) setGesture(currentGesture)
    
    if (!hand1[8]) return
    const indexTip = hand1[8]
    // Improved coordinate mapping:
    // X and Y use viewport size, Z depth is scaled more predictably
    const targetX = (indexTip.x - 0.5) * viewport.width
    const targetY = (0.5 - indexTip.y) * viewport.height // Invert Y because screen Y is top-to-bottom
    // Scale Z to be more interactive around the z=0 plane where shapes are
    const targetZ = indexTip.z * -15 + 3

    // Smooth lerping for movement (0.2 for more responsiveness)
    currentPos.current[0] += (targetX - currentPos.current[0]) * 0.2
    currentPos.current[1] += (targetY - currentPos.current[1]) * 0.2
    currentPos.current[2] += (targetZ - currentPos.current[2]) * 0.2

    const [x, y, z] = currentPos.current

    const now = state.clock.getElapsedTime()

    // Hover and Pick Logic
    if (!isCreateMode) {
      const pinchPos = new THREE.Vector3(x, y, z)
      let closestId = null
      let minDistance = 1.5 // Maximum picking radius

      // Get latest shapes from store
      const currentShapes = useStore.getState().shapes

      currentShapes.forEach((shape) => {
        const shapePos = new THREE.Vector3(...shape.position)
        const dist = pinchPos.distanceTo(shapePos)
        
        // Use a distance threshold based on shape scale
        const pickingThreshold = 0.8 * shape.scale
        if (dist < pickingThreshold && dist < minDistance) {
          minDistance = dist
          closestId = shape.id
        }
      })

      if (closestId !== hoveredId) {
        setHoveredId(closestId)
      }

      if (currentGesture === 'pinch') {
        if (!grabbedId.current && closestId) {
          grabbedId.current = closestId
        }
        
        if (grabbedId.current) {
          updateShapePosition(grabbedId.current, [x, y, z])
        }
      } else {
        grabbedId.current = null
      }
    } else if (currentGesture === 'pinch') {
      // Create mode trail logic
      if (now - lastCreateTime.current > 0.05) {
        addShape({
          id: Math.random().toString(36).substr(2, 9),
          type: 'sphere',
          position: [x, y, z],
          color: `hsl(${Math.sin(now) * 360}, 70%, 60%)`,
          scale: 0.15
        })
        lastCreateTime.current = now
      }
    }

    if (currentGesture === 'fist') {
      // Clear all shapes if fist is held for 1 second
      if (now - lastFistTime.current > 1.5) {
        useStore.getState().clearShapes()
        lastFistTime.current = now
      }
    } else {
      lastFistTime.current = now
    }

    // Visual feedback logic could be added here
  })

  return (
    <>
      <HandMesh 
        landmarks={handData?.landmarks?.[0] || null} 
        viewport={viewport} 
        gesture={gesture}
      />
      {handData?.landmarks?.[1] && (
        <HandMesh 
          landmarks={handData.landmarks[1]} 
          viewport={viewport} 
          gesture={checkGesture(handData.landmarks[1])}
        />
      )}
    </>
  )
}

export default InteractionLayer
