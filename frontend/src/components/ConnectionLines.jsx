
import React, { useMemo } from "react";
import * as THREE from "three";

const ConnectionLines = ({ modules = [], opacity = 1 }) => {
  const lines = useMemo(() => {
    return modules.map((module) => {
      const points = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(...module.position),
      ];

      return new THREE.BufferGeometry().setFromPoints(points);
    });
  }, [modules]);

  return (
    <group>
      {modules.map((module, index) => (
        <group key={index}>
          {/* Soft glow */}
          <line geometry={lines[index]}>
            <lineBasicMaterial
              transparent
              opacity={0.12 * opacity}
            />
          </line>

          {/* Main connection */}
          <line geometry={lines[index]}>
            <lineBasicMaterial
              transparent
              opacity={0.55 * opacity}
            />
          </line>

          {/* Connection endpoint */}
          <mesh position={module.position}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshBasicMaterial
              transparent
              opacity={opacity}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export default ConnectionLines;
