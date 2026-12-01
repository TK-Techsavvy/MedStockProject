
import React from "react";
import { Html } from "@react-three/drei";

const SystemOrbit = ({ modules = [], opacity = 1 }) => {
  return (
    <group>
      {modules.map((module, index) => {
        const Icon = module.icon;

        return (
          <group
            key={index}
            position={module.position}
          >
            <Html
              center
              transform={false}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
                  opacity,
                  transition: "opacity 0.1s linear",
                }}
              >
                {/* Icon circle */}
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      "rgba(0, 84, 154, 0.92)",
                    border:
                      "1px solid rgba(100, 190, 255, 0.9)",
                    boxShadow:
                      "0 0 16px rgba(0, 140, 255, 0.75)",
                  }}
                >
                  <Icon
                    size={19}
                    color="#ffffff"
                  />
                </div>

                {/* Module name */}
                <div
                  style={{
                    marginTop: "7px",
                    color: "#ffffff",
                    fontSize: "9px",
                    fontWeight: "600",
                    whiteSpace: "nowrap",
                    textAlign: "center",
                    textShadow:
                      "0 0 8px rgba(0, 0, 0, 0.95)",
                  }}
                >
                  {module.name}
                </div>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

export default SystemOrbit;
