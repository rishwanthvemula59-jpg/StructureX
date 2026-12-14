import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { useSimulationStore } from '../store/useSimulationStore';
import type { StructuralMember, StructuralNode } from '../types/structural';

const TRUSS_HALF_WIDTH = 1.8; // meters (z = -1.8 and z = +1.8)
const BRIDGE_CENTER_X = 12.0;

function getMemberColor(
  member: StructuralMember,
  isSelected: boolean,
  viewMode: string,
  axialForce: number | undefined
): string {
  if (!member.enabled) return '#EF4444';
  if (isSelected) return '#60A5FA';
  if (viewMode === 'stress' || viewMode === 'deformed') {
    if (axialForce === undefined) return '#A8B5C4';
    if (axialForce > 100) return '#38BDF8'; // Tension
    if (axialForce < -100) return '#EF6262'; // Compression
  }
  return '#A8B5C4';
}

const CylinderMember: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  radius: number;
  color: string;
  wireframe: boolean;
  opacity?: number;
  onClick?: (e: { stopPropagation: () => void }) => void;
}> = ({ start, end, radius, color, wireframe, opacity = 1, onClick }) => {
  const { position, quaternion, length } = useMemo(() => {
    const vStart = new THREE.Vector3(...start);
    const vEnd = new THREE.Vector3(...end);
    const dir = new THREE.Vector3().subVectors(vEnd, vStart);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(vStart, vEnd).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { position: mid, quaternion: quat, length: len };
  }, [start, end]);

  if (length < 1e-5) return null;

  return (
    <mesh
      position={position}
      quaternion={quaternion}
      castShadow
      receiveShadow
      onClick={onClick}
    >
      <cylinderGeometry args={[radius, radius, length, 12]} />
      <meshStandardMaterial
        color={color}
        metalness={0.65}
        roughness={0.32}
        wireframe={wireframe}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
};

export const BridgeModel: React.FC = () => {
  const {
    model,
    activeModule,
    selectedNodeId,
    selectedMemberId,
    viewMode,
    showNodes,
    deformationScale,
    staticResult,
    stabilityResult,
    modalResult,
    activeModeIndex,
    vibrationPlaying,
    vibrationSpeed,
    vibrationAmplitude,
    vehiclePlaying,
    vehicleSpeed,
    selectNode,
    selectMember,
    updateVehiclePosition,
  } = useSimulationStore();

  const phaseRef = useRef(0);
  const vehiclePosRef = useRef(model.load_case?.vehicle_position ?? 12);

  // Sync ref when slider changes
  if (!vehiclePlaying && model.load_case) {
    vehiclePosRef.current = model.load_case.vehicle_position;
  }

  useFrame((_, delta) => {
    phaseRef.current += delta * vibrationSpeed * 4.0;
    if (vehiclePlaying && activeModule === 'load-analysis') {
      let nextX = vehiclePosRef.current + delta * vehicleSpeed;
      if (nextX > 24) nextX = 0;
      vehiclePosRef.current = nextX;
      updateVehiclePosition(Number(nextX.toFixed(2)));
    }
  });

  const forceByMember = useMemo(() => {
    const map = new Map<string, number>();
    staticResult?.member_forces.forEach((mf) => {
      map.set(mf.member_id, mf.axial_force);
    });
    return map;
  }, [staticResult]);

  // Compute displayed node positions (with static deformation, null-space, or modal vibration)
  const displayedNodes = useMemo(() => {
    const map = new Map<string, [number, number]>();
    const activeMode = modalResult?.modes[activeModeIndex];

    model.nodes.forEach((n, idx) => {
      let dx = 0;
      let dy = 0;

      if (
        (viewMode === 'deformed' || activeModule === 'load-analysis') &&
        staticResult?.is_solvable &&
        staticResult.displacements[n.id]
      ) {
        const [ux, uy] = staticResult.displacements[n.id];
        dx += ux * deformationScale;
        dy += uy * deformationScale;
      }

      if (
        activeModule === 'stability' &&
        stabilityResult &&
        !stabilityResult.is_stable &&
        stabilityResult.null_space_modes.length > 0
      ) {
        const mode = stabilityResult.null_space_modes[0];
        const osc = Math.sin(phaseRef.current);
        dx += (mode[2 * idx] ?? 0) * 0.8 * osc;
        dy += (mode[2 * idx + 1] ?? 0) * 0.8 * osc;
      }

      if (
        activeModule === 'vibration' &&
        modalResult?.is_solvable &&
        activeMode &&
        activeMode.eigenvector[n.id]
      ) {
        const osc = vibrationPlaying ? Math.sin(phaseRef.current) : 1.0;
        const [vx, vy] = activeMode.eigenvector[n.id];
        dx += vx * vibrationAmplitude * osc;
        dy += vy * vibrationAmplitude * osc;
      }

      map.set(n.id, [n.x - BRIDGE_CENTER_X + dx, n.y + dy]);
    });
    return map;
  }, [
    model.nodes,
    viewMode,
    activeModule,
    staticResult,
    deformationScale,
    stabilityResult,
    modalResult,
    activeModeIndex,
    vibrationPlaying,
    vibrationAmplitude,
  ]);

  const isWireframe = viewMode === 'wireframe';
  const vehicleX = (model.load_case?.vehicle_position ?? 12) - BRIDGE_CENTER_X;

  return (
    <group>
      {/* Concrete Abutments at x = -12 and x = +12 */}
      {[-12, 12].map((xPos) => (
        <mesh key={xPos} position={[xPos, -1.6, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.2, 2.8, 4.8]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} metalness={0.1} />
        </mesh>
      ))}

      {/* Road Deck */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[24.4, 0.22, TRUSS_HALF_WIDTH * 2 + 0.4]} />
        <meshStandardMaterial
          color="#161F2C"
          roughness={0.75}
          metalness={0.2}
          wireframe={isWireframe}
        />
      </mesh>

      {/* Truss Members (Front & Back planes + Cross-beams) */}
      {model.members.map((m) => {
        const p1 = displayedNodes.get(m.start_node_id);
        const p2 = displayedNodes.get(m.end_node_id);
        if (!p1 || !p2) return null;

        const isSelected = selectedMemberId === m.id;
        const color = getMemberColor(
          m,
          isSelected,
          viewMode,
          forceByMember.get(m.id)
        );
        const opacity = m.enabled ? 1.0 : 0.18;

        return (
          <group key={m.id}>
            <CylinderMember
              start={[p1[0], p1[1], TRUSS_HALF_WIDTH]}
              end={[p2[0], p2[1], TRUSS_HALF_WIDTH]}
              radius={isSelected ? 0.11 : 0.085}
              color={color}
              wireframe={isWireframe}
              opacity={opacity}
              onClick={(e) => {
                e.stopPropagation();
                selectMember(m.id);
              }}
            />
            <CylinderMember
              start={[p1[0], p1[1], -TRUSS_HALF_WIDTH]}
              end={[p2[0], p2[1], -TRUSS_HALF_WIDTH]}
              radius={isSelected ? 0.11 : 0.085}
              color={color}
              wireframe={isWireframe}
              opacity={opacity}
              onClick={(e) => {
                e.stopPropagation();
                selectMember(m.id);
              }}
            />
          </group>
        );
      })}

      {/* Transverse Cross-Bracing between Front & Back Truss */}
      {model.nodes.map((n) => {
        const p = displayedNodes.get(n.id);
        if (!p) return null;
        return (
          <CylinderMember
            key={`cross-${n.id}`}
            start={[p[0], p[1], -TRUSS_HALF_WIDTH]}
            end={[p[0], p[1], TRUSS_HALF_WIDTH]}
            radius={0.055}
            color="#475569"
            wireframe={isWireframe}
          />
        );
      })}

      {/* Structural Nodes & Support Symbols */}
      {showNodes &&
        model.nodes.map((n: StructuralNode) => {
          const p = displayedNodes.get(n.id);
          if (!p) return null;
          const isSelected = selectedNodeId === n.id;
          const nodeColor = isSelected
            ? '#60A5FA'
            : n.support !== 'free'
            ? '#34D399'
            : '#CBD5E1';

          return (
            <group key={n.id}>
              {[TRUSS_HALF_WIDTH, -TRUSS_HALF_WIDTH].map((zPos, i) => (
                <mesh
                  key={i}
                  position={[p[0], p[1], zPos]}
                  castShadow
                  onClick={(e) => {
                    e.stopPropagation();
                    selectNode(n.id);
                  }}
                >
                  <sphereGeometry args={[isSelected ? 0.2 : 0.15, 16, 16]} />
                  <meshStandardMaterial
                    color={nodeColor}
                    metalness={0.5}
                    roughness={0.3}
                  />
                </mesh>
              ))}

              {/* Support Geometry */}
              {n.support === 'pin' && (
                <mesh position={[p[0], p[1] - 0.35, 0]} castShadow>
                  <coneGeometry args={[0.35, 0.55, 4]} />
                  <meshStandardMaterial color="#34D399" roughness={0.4} />
                </mesh>
              )}
              {n.support === 'roller' && (
                <group position={[p[0], p[1] - 0.32, 0]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.2, 0.2, 0.6, 16]} />
                    <meshStandardMaterial color="#34D399" roughness={0.4} />
                  </mesh>
                </group>
              )}

              {/* Selected Node Floating Coordinate Annotation */}
              {isSelected && (
                <Html position={[p[0], p[1] + 0.55, TRUSS_HALF_WIDTH]} center>
                  <div className="pointer-events-none rounded border border-[#3B82F6]/60 bg-[#0B1016]/90 px-2 py-0.5 font-mono text-[11px] text-[#F1F5F9] shadow-lg whitespace-nowrap">
                    {n.id} ({n.x.toFixed(1)}, {n.y.toFixed(1)}) m
                  </div>
                </Html>
              )}

              {/* Applied Force Vector Arrow */}
              {(Math.abs(n.force.fx) > 100 || Math.abs(n.force.fy) > 100) && (
                <ForceArrow
                  origin={[p[0], p[1], TRUSS_HALF_WIDTH + 0.2]}
                  fx={n.force.fx}
                  fy={n.force.fy}
                  showComponents={activeModule === 'geometry'}
                />
              )}
            </group>
          );
        })}

      {/* Movable Vehicle (Module 5) */}
      {(activeModule === 'load-analysis' || (model.load_case?.vehicle_load ?? 0) > 0) && (
        <group position={[vehicleX, 0.38, 0]}>
          {/* Chassis */}
          <mesh castShadow>
            <boxGeometry args={[2.4, 0.65, 1.5]} />
            <meshStandardMaterial color="#F5B942" metalness={0.4} roughness={0.35} />
          </mesh>
          {/* Cab */}
          <mesh position={[0.75, 0.5, 0]} castShadow>
            <boxGeometry args={[0.85, 0.55, 1.4]} />
            <meshStandardMaterial color="#D97706" metalness={0.4} roughness={0.35} />
          </mesh>
          {/* Wheels */}
          {[-0.8, 0.8].map((wx) =>
            [-0.78, 0.78].map((wz) => (
              <mesh
                key={`${wx}-${wz}`}
                position={[wx, -0.32, wz]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.22, 0.22, 0.18, 16]} />
                <meshStandardMaterial color="#0F172A" roughness={0.8} />
              </mesh>
            ))
          )}
        </group>
      )}
    </group>
  );
};

const ForceArrow: React.FC<{
  origin: [number, number, number];
  fx: number;
  fy: number;
  showComponents: boolean;
}> = ({ origin, fx, fy, showComponents }) => {
  const scale = 1 / 45000; // 100 kN -> ~2.2 m
  const vx = fx * scale;
  const vy = fy * scale;
  const end: [number, number, number] = [origin[0] + vx, origin[1] + vy, origin[2]];

  return (
    <group>
      <Line points={[origin, end]} color="#F5B942" lineWidth={3} />
      {showComponents && Math.abs(vx) > 0.05 && (
        <Line
          points={[origin, [origin[0] + vx, origin[1], origin[2]]]}
          color="#3B82F6"
          lineWidth={2}
          dashed
        />
      )}
      {showComponents && Math.abs(vy) > 0.05 && (
        <Line
          points={[origin, [origin[0], origin[1] + vy, origin[2]]]}
          color="#34D399"
          lineWidth={2}
          dashed
        />
      )}
    </group>
  );
};
