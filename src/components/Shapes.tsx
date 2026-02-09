import { useStore } from '../store/useStore'

const Shape = ({ data, isHovered }: { data: any, isHovered: boolean }) => {
  const { type, position, color, scale } = data

  return (
    <mesh 
      position={position} 
      castShadow 
      receiveShadow 
      scale={isHovered ? [scale * 1.2, scale * 1.2, scale * 1.2] : [scale, scale, scale]}
    >
      {type === 'box' && <boxGeometry args={[1, 1, 1]} />}
      {type === 'sphere' && <sphereGeometry args={[0.6, 32, 32]} />}
      {type === 'torus' && <torusGeometry args={[0.5, 0.2, 16, 100]} />}
      {type === 'cylinder' && <cylinderGeometry args={[0.5, 0.5, 1, 32]} />}
      {type === 'icosahedron' && <icosahedronGeometry args={[0.7, 0]} />}
      {type === 'octahedron' && <octahedronGeometry args={[0.7, 0]} />}
      {type === 'dodecahedron' && <dodecahedronGeometry args={[0.7, 0]} />}
      {type === 'cone' && <coneGeometry args={[0.6, 1.2, 32]} />}
      <meshStandardMaterial 
        color={color} 
        emissive={isHovered ? color : '#000000'}
        emissiveIntensity={isHovered ? 0.5 : 0}
      />
    </mesh>
  )
}

const Shapes = () => {
  const shapes = useStore((state) => state.shapes)
  const hoveredId = useStore((state) => state.hoveredId)

  return (
    <>
      {shapes.map((shape) => (
        <Shape key={shape.id} data={shape} isHovered={hoveredId === shape.id} />
      ))}
    </>
  )
}

export default Shapes
