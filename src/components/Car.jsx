import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useKeyboard } from '../utils/useKeyboard';
import { mqttService } from '../utils/mqtt';

// Constants
const SPEED = 0.5; // Distance per space press
const DECAY = 0.05; // Visual smooth slide
const FINISH_LINE = 50;

export function Car({ isLocal, playerState, onFinish, positionOffset = 0 }) {
    const meshRef = useRef();
    const keys = useKeyboard();
    const [progress, setProgress] = useState(0);
    const [hasFinished, setHasFinished] = useState(false);
    const [lastSpaceState, setLastSpaceState] = useState(false);

    useFrame((state, delta) => {
        if (!meshRef.current) return;

        if (isLocal) {
            if (hasFinished) return;

            // Handle Space mash
            const isSpacePressed = keys['Space'] || false;
            if (isSpacePressed && !lastSpaceState) {
                // Just pressed down
                const newProgress = Math.min(progress + SPEED, FINISH_LINE);
                setProgress(newProgress);

                // Publish new state immediately
                mqttService.publishMyState({ progress: newProgress, z: newProgress });

                if (newProgress >= FINISH_LINE) {
                    setHasFinished(true);
                    // Measure time taken (rough estimate internally, or we can use Date.now diff if we track start time)
                    onFinish && onFinish(Date.now()); // Send completion timestamp
                }
            }
            setLastSpaceState(isSpacePressed);

            // Smooth visual movement towards target progress
            meshRef.current.position.z = -progress;

        } else {
            // Remote player - smoothly interpolate to their reported progress
            if (playerState) {
                const targetZ = -(playerState.progress || 0);
                // Simple lerp
                meshRef.current.position.z += (targetZ - meshRef.current.position.z) * 0.1;
            }
        }
    });

    const color = isLocal
        ? (mqttService.getRandomColor && '#3b82f6') // Blue for local
        : (playerState?.color || '#ef4444'); // Red for remote default

    return (
        <group position={[positionOffset, 0.5, 0]}>
            <mesh ref={meshRef} castShadow receiveShadow>
                {/* Simple box car */}
                <boxGeometry args={[1, 1, 2.5]} />
                <meshStandardMaterial color={color} roughness={0.2} metalness={0.8} />
            </mesh>
        </group>
    );
}
