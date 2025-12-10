import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandMetrics } from '../types';

interface WebcamHandlerProps {
  onHandUpdate: (metrics: HandMetrics) => void;
}

const WebcamHandler: React.FC<WebcamHandlerProps> = ({ onHandUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      
      setLoading(false);
      startWebcam();
    };

    const startWebcam = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener("loadeddata", predict);
          }
        } catch (err) {
          console.error("Error accessing webcam:", err);
          setLoading(false);
        }
      }
    };

    const predict = async () => {
      if (videoRef.current && handLandmarker) {
        // Only detect if video has sufficient data
        if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
            const startTimeMs = performance.now();
            const result = handLandmarker.detectForVideo(videoRef.current, startTimeMs);

            if (result.landmarks && result.landmarks.length > 0) {
              const landmarks = result.landmarks[0];
              
              // Calculate openness
              // Wrist is index 0. Tips are 4, 8, 12, 16, 20.
              const wrist = landmarks[0];
              const tips = [4, 8, 12, 16, 20];
              let totalDist = 0;
              
              tips.forEach(idx => {
                const tip = landmarks[idx];
                const dist = Math.sqrt(
                  Math.pow(tip.x - wrist.x, 2) + 
                  Math.pow(tip.y - wrist.y, 2) + 
                  Math.pow(tip.z - wrist.z, 2)
                );
                totalDist += dist;
              });

              const avgDist = totalDist / 5;
              
              // Normalize Openness
              const minVal = 0.15;
              const maxVal = 0.45;
              const normalizedOpenness = Math.min(Math.max((avgDist - minVal) / (maxVal - minVal), 0), 1);

              // Calculate Position (Centroid)
              // MediaPipe coordinates are normalized [0,1]. (0,0) is top-left.
              // We need to invert X because the webcam is usually mirrored for the user.
              // We map x: [0, 1] -> [-1, 1]
              // We map y: [0, 1] -> [1, -1] (In 3D, positive Y is up)
              
              // Use wrist (0) and middle finger mcp (9) for a stable center
              const centerX = (landmarks[0].x + landmarks[9].x) / 2;
              const centerY = (landmarks[0].y + landmarks[9].y) / 2;

              // Adjust sensitivity factor (3.0 makes it cover more screen space with less hand movement)
              const mappedX = (centerX - 0.5) * -2 * 4.0; 
              const mappedY = (centerY - 0.5) * -2 * 3.0; 

              onHandUpdate({
                detected: true,
                openness: normalizedOpenness,
                isOpen: normalizedOpenness > 0.5,
                position: { x: mappedX, y: mappedY }
              });
            } else {
              onHandUpdate({
                detected: false,
                openness: 0,
                isOpen: false,
                position: { x: 0, y: 0 }
              });
            }
        }
      }
      animationFrameId = requestAnimationFrame(predict);
    };

    setupMediaPipe();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (handLandmarker) handLandmarker.close();
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(t => t.stop());
      }
    };
  }, [onHandUpdate]);

  return (
    <div className="absolute bottom-4 left-4 z-20 overflow-hidden rounded-lg border-2 border-white/20 shadow-lg bg-black/50 backdrop-blur-sm">
        {loading && <div className="p-4 text-white text-xs">Loading Hand Tracking...</div>}
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline
          className={`w-32 h-24 object-cover transform -scale-x-100 opacity-80 ${loading ? 'hidden' : 'block'}`}
        />
        <div className="absolute top-1 left-1 text-[10px] text-white/70 bg-black/40 px-1 rounded">Input</div>
    </div>
  );
};

export default WebcamHandler;