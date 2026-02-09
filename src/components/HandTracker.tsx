import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision'

interface HandTrackerProps {
  onHandUpdate: (data: any) => void
}

const HandTracker = ({ onHandUpdate }: HandTrackerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [landmarker, setLandmarker] = useState<HandLandmarker | null>(null)
  const requestRef = useRef<number>()

  useEffect(() => {
    async function setupLandmarker() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        )
        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        })
        if (handLandmarker) {
          setLandmarker(handLandmarker)
        }
      } catch (error) {
        console.error("Failed to setup HandLandmarker:", error)
      }
    }
    setupLandmarker()
  }, [])

  useEffect(() => {
    if (!landmarker) return

    const startVideo = async () => {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 },
          })
          if (videoRef.current) {
            videoRef.current.srcObject = stream
            videoRef.current.onloadedmetadata = () => {
              if (videoRef.current && canvasRef.current) {
                canvasRef.current.width = videoRef.current.videoWidth
                canvasRef.current.height = videoRef.current.videoHeight
              }
              videoRef.current?.play().catch(e => console.error("Video play error:", e))
            }
          }
        }
      } catch (error) {
        console.error("Webcam access error:", error)
      }
    }

    startVideo()
  }, [landmarker])

  const detect = () => {
    if (landmarker && videoRef.current && videoRef.current.readyState >= 2) {
      try {
        const startTimeMs = performance.now()
        const results = landmarker.detectForVideo(videoRef.current, startTimeMs)
        
        if (results) {
          onHandUpdate(results)

          // Draw landmarks on canvas
          if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d')
            if (ctx) {
              const drawingUtils = new DrawingUtils(ctx)
              ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
              
              if (results.landmarks) {
                for (const landmarks of results.landmarks) {
                  drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, {
                    color: "#00FF00",
                    lineWidth: 2
                  })
                  drawingUtils.drawLandmarks(landmarks, {
                    color: "#FF0000",
                    lineWidth: 1,
                    radius: 2
                  })
                }
              }
            }
          }
        }
      } catch (error) {
        console.error("Detection error:", error)
      }
    }
    requestRef.current = requestAnimationFrame(detect)
  }

  useEffect(() => {
    requestRef.current = requestAnimationFrame(detect)
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current)
    }
  }, [landmarker])

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      right: '20px',
      width: '320px', // Increased size for better visibility
      height: '240px',
      border: '2px solid white',
      borderRadius: '8px',
      overflow: 'hidden',
      zIndex: 10,
      transform: 'scaleX(-1)' // Mirror the video and canvas
    }}>
      <video
        ref={videoRef}
        style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%', 
          height: '100%', 
          objectFit: 'cover' 
        }}
        muted
        playsInline
      />
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover'
        }}
      />
    </div>
  )
}

export default HandTracker
