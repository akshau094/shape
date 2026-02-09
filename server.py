import cv2
import mediapipe as mp
import math
from flask import Flask
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import threading
import time
import base64

# --- LOGIC COPIED FROM HAND_PICKING.PY ---
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.7
)

def calculate_distance(p1, p2):
    return math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2 + (p1.z - p2.z)**2)

def check_gesture(landmarks):
    # 0: Wrist, 4: Thumb Tip, 8: Index Tip, 12: Middle Tip, 16: Ring Tip, 20: Pinky Tip
    wrist = landmarks[0]
    
    # Finger tips and bases
    finger_tips = [8, 12, 16, 20]
    finger_bases = [5, 9, 13, 17]
    
    extended_fingers = []
    for i in range(len(finger_tips)):
        tip = landmarks[finger_tips[i]]
        base = landmarks[finger_bases[i]]
        dist_tip = math.sqrt((tip.x - wrist.x)**2 + (tip.y - wrist.y)**2)
        dist_base = math.sqrt((base.x - wrist.x)**2 + (base.y - wrist.y)**2)
        extended_fingers.append(dist_tip > dist_base)
        
    thumb_tip = landmarks[4]
    thumb_base = landmarks[2]
    thumb_extended = math.sqrt((thumb_tip.x - wrist.x)**2 + (thumb_tip.y - wrist.y)**2) > \
                     math.sqrt((thumb_base.x - wrist.x)**2 + (thumb_base.y - wrist.y)**2)
    
    num_extended = sum(extended_fingers) + (1 if thumb_extended else 0)
    
    # Pinch Detection - Increased threshold for easier picking
    index_tip = landmarks[8]
    pinch_dist = calculate_distance(thumb_tip, index_tip)
    if pinch_dist < 0.08: return "pinch"
    if num_extended == 0: return "fist"
    if num_extended == 1 and extended_fingers[0]: return "point"
    if num_extended >= 4: return "open"
    return "none"

# --- SERVER SETUP ---
app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='eventlet')

def run_server():
    socketio.run(app, port=5001, debug=False, use_reloader=False)

if __name__ == '__main__':
    # Start the WebSocket server in a background thread
    server_thread = threading.Thread(target=run_server)
    server_thread.daemon = True
    server_thread.start()
    
    # Try multiple camera indices if 0 fails
    cap = None
    for index in [0, 1, 2]:
        print(f"Attempting to open camera {index} with CAP_DSHOW...")
        cap = cv2.VideoCapture(index + cv2.CAP_DSHOW)
        if cap.isOpened():
            print(f"Successfully opened camera {index}")
            break
        print(f"Camera {index} failed. Trying without DSHOW...")
        cap = cv2.VideoCapture(index)
        if cap.isOpened():
            print(f"Successfully opened camera {index}")
            break
        cap.release()
    
    if not cap or not cap.isOpened():
        print("ERROR: Could not open any camera.")
        exit(1)

    print("Python Tracking Server Started...")
    
    while cap.isOpened():
        success, image = cap.read()
        if not success:
            print("Failed to grab frame")
            time.sleep(0.1)
            continue

        image = cv2.flip(image, 1)
        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        results = hands.process(rgb_image)

        if results.multi_hand_landmarks:
            for hand_landmarks in results.multi_hand_landmarks:
                landmarks_list = []
                for lm in hand_landmarks.landmark:
                    landmarks_list.append({'x': lm.x, 'y': lm.y, 'z': lm.z})
                
                gesture = check_gesture(hand_landmarks.landmark)
                
                # Emit hand data
                socketio.emit('hand_data', {
                    'landmarks': landmarks_list,
                    'gesture': gesture
                })

                # DRAW LANDMARKS ON THE IMAGE FOR REACT TO SEE
                mp.solutions.drawing_utils.draw_landmarks(
                    image, hand_landmarks, mp_hands.HAND_CONNECTIONS,
                    mp.solutions.drawing_styles.get_default_hand_landmarks_style(),
                    mp.solutions.drawing_styles.get_default_hand_connections_style())
                
                # Debug print
                if time.time() % 2 < 0.1:
                    print(f"Hand detected! Gesture: {gesture}")

        # --- STREAM VIDEO TO REACT ---
        # Resize for faster transmission
        small_frame = cv2.resize(image, (320, 240))
        _, buffer = cv2.imencode('.jpg', small_frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
        frame_base64 = base64.b64encode(buffer).decode('utf-8')
        socketio.emit('video_frame', f"data:image/jpeg;base64,{frame_base64}")
        
        # Periodic heartbeat/debug
        if time.time() % 5 < 0.1:
            print("Server streaming...")

    cap.release()
    cv2.destroyAllWindows()
