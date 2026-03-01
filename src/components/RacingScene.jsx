import React, { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky, Environment, ContactShadows, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { Car } from './Car';

const FINISH_LINE_DIST = 50;

function Track() {
    return (
        <group>
            {/* Ground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.01, -FINISH_LINE_DIST / 2]}>
                <planeGeometry args={[100, 200]} />
                <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>

            {/* Grid lines feeling */}
            <gridHelper args={[100, 100, '#334155', '#1e293b']} position={[0, 0, -FINISH_LINE_DIST / 2]} />

            {/* Start Line */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1]}>
                <planeGeometry args={[40, 2]} />
                <meshStandardMaterial color="#ffffff" />
            </mesh>

            {/* Finish Line (Checkerboard simplified) */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -FINISH_LINE_DIST]}>
                <planeGeometry args={[40, 2]} />
                <meshStandardMaterial color="#ef4444" />
            </mesh>
        </group>
    );
}

export default function RacingScene({ localPlayerId, remotePlayers, onFinish }) {
    const [startTime, setStartTime] = useState(null);

    useEffect(() => {
        setStartTime(Date.now());
    }, []);

    const handleFinish = (finishTimestamp) => {
        if (!startTime) return;
        // Time in seconds with 2 decimal places
        const duration = ((finishTimestamp - startTime) / 1000).toFixed(2);
        onFinish && onFinish(Number(duration));
    };

    // Convert remotePlayers object into an array and assign lanes
    const remoteArr = Object.values(remotePlayers);

    return (
        <Canvas shadows camera={{ position: [0, 8, 10], fov: 45 }}>
            <Suspense fallback={null}>
                <Sky sunPosition={[100, 20, 100]} turbidity={0.3} rayleigh={0.5} />
                <ambientLight intensity={0.5} />
                <directionalLight
                    castShadow
                    position={[10, 20, 10]}
                    intensity={1.5}
                    shadow-mapSize={[1024, 1024]}
                    shadow-camera-far={100}
                    shadow-camera-left={-20}
                    shadow-camera-right={20}
                    shadow-camera-top={20}
                    shadow-camera-bottom={-100}
                />
                <Environment preset="city" />

                <Track />

                {/* Local Player: Always Center Lane */}
                <Car
                    isLocal={true}
                    positionOffset={0}
                    onFinish={handleFinish}
                />

                {/* Remote Players: Spread outwards from center */}
                {remoteArr.map((p, idx) => {
                    // Distribute lanes: 1, -1, 2, -2, 3, -3... spacing 3 units apart
                    const sign = idx % 2 === 0 ? 1 : -1;
                    const dist = Math.ceil((idx + 1) / 2) * 3;
                    const laneOffset = dist * sign;

                    return (
                        <Car
                            key={p.id}
                            isLocal={false}
                            playerState={p}
                            positionOffset={laneOffset}
                        />
                    );
                })}

                <ContactShadows position={[0, -0.01, 0]} opacity={0.4} scale={20} blur={2} far={10} />
            </Suspense>
        </Canvas>
    );
}
