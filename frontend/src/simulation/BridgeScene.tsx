import React, { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useSimulationStore } from '../store/useSimulationStore';
import { BridgeModel } from './BridgeModel';

const CameraRig: React.FC = () => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cameraPreset = useSimulationStore((s) => s.cameraPreset);

  useEffect(() => {
    const target = [0, 1.8, 0] as const;
    if (cameraPreset === 'perspective') {
      camera.position.set(16, 10, 22);
    } else if (cameraPreset === 'side') {
      camera.position.set(0, 2.2, 26);
    } else if (cameraPreset === 'top') {
      camera.position.set(0, 28, 0.01);
    } else if (cameraPreset === 'front') {
      camera.position.set(28, 3, 0);
    }
    camera.lookAt(...target);
    if (controlsRef.current) {
      controlsRef.current.target.set(...target);
      controlsRef.current.update();
    }
  }, [cameraPreset, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={55}
    />
  );
};

export const BridgeScene: React.FC = () => {
  const showGrid = useSimulationStore((s) => s.showGrid);

  return (
    <div className="relative h-full w-full bg-[#0B1016]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [16, 10, 22], fov: 42, near: 0.1, far: 200 }}
      >
        <color attach="background" args={['#0B1016']} />
        <fog attach="fog" args={['#0B1016', 35, 90]} />

        <ambientLight intensity={0.45} />
        <directionalLight
          position={[15, 25, 18]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-12, 10, -14]} intensity={0.4} color="#60A5FA" />

        {showGrid && (
          <Grid
            position={[0, -3.0, 0]}
            args={[60, 60]}
            cellSize={1}
            cellThickness={0.6}
            cellColor="#1A2430"
            sectionSize={5}
            sectionThickness={1.2}
            sectionColor="#283544"
            fadeDistance={48}
          />
        )}

        <BridgeModel />
        <CameraRig />
      </Canvas>
    </div>
  );
};
