import cv2
import mediapipe as mp
import math
import numpy as np

# Initialize MediaPipe Hands
mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.7
)

# Object State
# Each object: [x, y, radius, color, id]
# Coordinates are normalized (0 to 1) to match screen size
objects = [
    {"pos": [0.3, 0.5], "radius": 40, "color": (0, 0, 255), "id": "red_ball"},
    {"pos": [0.7, 0.5], "radius": 40, "color": (255, 0, 0), "id": "blue_ball"},
    {"pos": [0.5, 0.2], "radius": 40, "color": (0, 255, 0), "id": "green_ball"}
]

grabbed_id = None
hovered_id = None

def calculate_distance(p1, p2):
    return math.sqrt((p1[0] - p2[0])**2 + (p1[1] - p2[1])**2)

# Initialize Webcam
cap = cv2.VideoCapture(0)

print("Starting Python Object Picking...")
print("Instructions:")
print("- Pinch (Thumb + Index) to grab an object")
print("- Move your hand to move the object")
print("- Release pinch to drop")
print("- Press 'q' to quit")

while cap.isOpened():
    success, image = cap.read()
    if not success:
        continue

    # Flip and convert to RGB
    image = cv2.flip(image, 1)
    h, w, c = image.shape
    rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    results = hands.process(rgb_image)

    current_hand_pos = None
    is_pinching = False

    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            # 1. Get positions of thumb tip (4) and index tip (8)
            thumb_tip = hand_landmarks.landmark[4]
            index_tip = hand_landmarks.landmark[8]
            
            # Convert to pixel coordinates
            tx, ty = thumb_tip.x, thumb_tip.y
            ix, iy = index_tip.x, index_tip.y
            
            # Center point of the pinch
            pinch_center = [(tx + ix) / 2, (ty + iy) / 2]
            current_hand_pos = pinch_center
            
            # Calculate pinch distance (normalized)
            dist = math.sqrt((tx - ix)**2 + (ty - iy)**2)
            is_pinching = dist < 0.05

            # Draw Hand Landmarks
            mp_drawing.draw_landmarks(image, hand_landmarks, mp_hands.HAND_CONNECTIONS)

    # Logic for Hovering and Picking
    hovered_id = None
    if current_hand_pos:
        # Check for nearest object
        min_dist = 0.1 # Picking radius
        for obj in objects:
            d = calculate_distance(current_hand_pos, obj["pos"])
            if d < min_dist:
                hovered_id = obj["id"]
                break

        # Handle Grabbing
        if is_pinching:
            if grabbed_id is None:
                if hovered_id:
                    grabbed_id = hovered_id
            else:
                # Move the grabbed object
                for obj in objects:
                    if obj["id"] == grabbed_id:
                        obj["pos"] = current_hand_pos
        else:
            grabbed_id = None

    # Draw Objects
    for obj in objects:
        pos_px = (int(obj["pos"][0] * w), int(obj["pos"][1] * h))
        
        # Visual feedback: thickness changes if hovered or grabbed
        thickness = -1 # Filled
        border_color = (255, 255, 255)
        
        if obj["id"] == grabbed_id:
            cv2.circle(image, pos_px, obj["radius"] + 10, (255, 255, 255), 2)
        elif obj["id"] == hovered_id:
            cv2.circle(image, pos_px, obj["radius"] + 5, (200, 200, 200), 2)
            
        cv2.circle(image, pos_px, obj["radius"], obj["color"], thickness)

    # UI Text
    cv2.putText(image, f"Grabbed: {grabbed_id}", (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
    status = "PINCHING" if is_pinching else "OPEN"
    cv2.putText(image, f"Hand: {status}", (10, 90), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0) if is_pinching else (255, 255, 255), 2)

    cv2.imshow('Object Picking - Python', image)
    
    if cv2.waitKey(5) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
