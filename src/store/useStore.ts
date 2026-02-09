import { create } from 'zustand'

interface ShapeData {
  id: string
  type: 'box' | 'sphere' | 'torus' | 'cylinder' | 'icosahedron' | 'octahedron' | 'dodecahedron' | 'cone'
  position: [number, number, number]
  color: string
  scale: number
}

interface State {
  shapes: ShapeData[]
  isCreateMode: boolean
  hoveredId: string | null
  setHoveredId: (id: string | null) => void
  setCreateMode: (val: boolean) => void
  updateShapePosition: (id: string, position: [number, number, number]) => void
  addShape: (shape: ShapeData) => void
  clearShapes: () => void
}

export const useStore = create<State>((set) => ({
  shapes: [
    { id: '1', type: 'box', position: [-2, 0, 0], color: '#ff4444', scale: 1 },
    { id: '2', type: 'sphere', position: [0, 0, 0], color: '#44ff44', scale: 1 },
    { id: '3', type: 'torus', position: [2, 0, 0], color: '#4444ff', scale: 1 },
  ],
  isCreateMode: false,
  hoveredId: null,
  setHoveredId: (hoveredId) => set({ hoveredId }),
  setCreateMode: (isCreateMode) => set({ isCreateMode }),
  updateShapePosition: (id, position) => set((state) => ({
    shapes: state.shapes.map((s) => s.id === id ? { ...s, position } : s)
  })),
  addShape: (shape) => set((state) => ({
    shapes: [...state.shapes, shape]
  })),
  clearShapes: () => set({ shapes: [] }),
}))
