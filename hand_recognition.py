import cv2
import mediapipe as mp
import math

# Initialize MediaPipe Hands
mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=2,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

def calculate_distance(p1, p2):
    return math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2 + (p1.z - p2.z)**2)

def check_gesture(landmarks):
    # Landmarks: 0: Wrist, 4: Thumb Tip, 8: Index Tip, 12: Middle Tip, 16: Ring Tip, 20: Pinky Tip
    wrist = landmarks[0]
    
    # Finger tips and bases
    finger_tips = [8, 12, 16, 20]
    finger_bases = [5, 9, 13, 17]
    
    # Check extended fingers
    extended_fingers = []
    for i in range(len(finger_tips)):
        tip = landmarks[finger_tips[i]]
        base = landmarks[finger_bases[i]]
        
        # Distance from wrist to tip vs wrist to base
        dist_tip = math.sqrt((tip.x - wrist.x)**2 + (tip.y - wrist.y)**2)
        dist_base = math.sqrt((base.x - wrist.x)**2 + (base.y - wrist.y)**2)
        extended_fingers.append(dist_tip > dist_base)
        
    # Thumb extension check
    thumb_tip = landmarks[4]
    thumb_base = landmarks[2]
    thumb_extended = math.sqrt((thumb_tip.x - wrist.x)**2 + (thumb_tip.y - wrist.y)**2) > \
                     math.sqrt((thumb_base.x - wrist.x)**2 + (thumb_base.y - wrist.y)**2)
    
    num_extended = sum(extended_fingers) + (1 if thumb_extended else 0)
    
    # 1. Pinch Detection (Thumb tip to Index tip)
    index_tip = landmarks[8]
    pinch_dist = calculate_distance(thumb_tip, index_tip)
    if pinch_dist < 0.05:
        return "PINCH"
    
    # 2. Fist Detection
    if num_extended == 0:
        return "FIST"
    
    # 3. Point Detection (Only index extended)
    if num_extended == 1 and extended_fingers[0]:
        return "POINT"
    
    # 4. Open Hand Detection
    if num_extended >= 4:
        return "OPEN"
    
    return "NONE"

# Initialize Webcam
cap = cv2.VideoCapture(0)

print("Starting Python Hand Recognition...")
print("Press 'q' to quit.")

while cap.isOpened():
    success, image = cap.read()
    if not success:
        print("Ignoring empty camera frame.")
        continue

    # Flip the image horizontally for a later selfie-view display
    # Convert the BGR image to RGB.
    image = cv2.flip(image, 1)
    results = hands.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))

    # Draw the hand annotations on the image.
    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            # Get gesture
            gesture = check_gesture(hand_landmarks.landmark)
            
            # Draw landmarks
            mp_drawing.draw_landmarks(
                image, hand_landmarks, mp_hands.HAND_CONNECTIONS)
            
            # Display gesture text
            # Get coordinates for text display (wrist position)
            h, w, c = image.shape
            cx, cy = int(hand_landmarks.landmark[0].x * w), int(hand_landmarks.landmark[0].y * h)
            
            cv2.putText(image, gesture, (cx, cy - 20), 
                        cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)

    # Display instructions
    cv2.putText(image, "Press 'q' to exit", (10, 30), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

    cv2.imshow('Hand Recognition - Python', image)
    
    if cv2.waitKey(5) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
