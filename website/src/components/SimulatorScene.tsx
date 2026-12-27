import { Canvas } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import { useEffect, useState } from "react";

// 3D "Agent Control Tower": the loop as a navigable game. The orb walks the
// grid through perceive (purple), plan (blue), act (green), reflect (amber)
// zones, visiting tool nodes. Deterministic tour; keyboard-free.
const PHASES = [
  { name: "PERCEIVE", color: "#8b5cf6", pos: [0, 0.5, 0] },
  { name: "PLAN", color: "#4f8cff", pos: [3, 0.5, 0] },
  { name: "ACT:tools", color: "#3fb27f", pos: [6, 0.5, 2] },
  { name: "ACT:guardrail", color: "#d95c5c", pos: [6, 0.5, -2] },
  { name: "OBSERVE", color: "#4f8cff", pos: [3, 0.5, -3] },
  { name: "REFLECT", color: "#d9a13c", pos: [0, 0.5, -3] },
] as const;

function AgentOrb({ step, autopilot }: { step: number; autopilot: boolean }) {
  const phase = PHASES[step % PHASES.length];
  return (
    <mesh position={[phase.pos[0], 1, phase.pos[2]]}>
      <sphereGeometry args={[0.45, 32, 32]} />
      <meshStandardMaterial emissive={phase.color} emissiveIntensity={autopilot ? 1.4 : 0.7} color={phase.color} />
    </mesh>
  );
}

function ToolNode({ pos, color }: { pos: [number, number, number]; color: string }) {
  return (
    <mesh position={pos}>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color={color} transparent opacity={0.85} />
    </mesh>
  );
}

export default function SimulatorScene(): React.ReactElement {
  const [step, setStep] = useState(0);
  const [autopilot, setAutopilot] = useState(true);

  useEffect(() => {
    if (!autopilot) return;
    const t = setInterval(() => setStep((s) => (s + 1) % PHASES.length), 1600);
    return () => clearInterval(t);
  }, [autopilot]);

  return (
    <div className="relative">
      <Canvas camera={{ position: [7, 6, 7], fov: 50 }}>
        <color attach="background" args={["#0b1220"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 8, 4]} intensity={1.2} />
        <Grid infiniteGrid cellColor="#22314f" sectionColor="#1b6b7a" fadeDistance={30} />
        {PHASES.map((p, i) => (
          <group key={p.name}>
            <ToolNode pos={[p.pos[0], 0.4, p.pos[2]]} color={p.color} />
            {i === step % PHASES.length && <AgentOrb step={step} autopilot={autopilot} />}
          </group>
        ))}
        <OrbitControls />
      </Canvas>
      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/85 px-3 py-2">
        <button
          className="rounded-full bg-sky-500 px-3 py-1 text-xs font-semibold text-white"
          onClick={() => { setAutopilot(false); setStep((s) => (s + 1) % PHASES.length); }}
        >
          Next phase
        </button>
        <button
          className={`rounded-full px-3 py-1 text-xs font-semibold ${autopilot ? "bg-teal-500 text-white" : "bg-slate-700 text-slate-200"}`}
          onClick={() => setAutopilot((a) => !a)}
          aria-pressed={autopilot}
        >
          Auto-pilot {autopilot ? "ON" : "OFF"}
        </button>
        <span data-testid="phase-label" className="text-xs font-bold text-slate-200">
          {PHASES[step % PHASES.length].name}
        </span>
      </div>
    </div>
  );
}
