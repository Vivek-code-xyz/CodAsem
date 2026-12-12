'use client';

import { usePortsStore } from '@/stores/portsStore';
import { PortScreen } from './PortScreen';

export function PortOverlayContainer() {
  const ports = usePortsStore((state) => state.ports);
  const toggleScreenVisible = usePortsStore((state) => state.toggleScreenVisible);

  const activePorts = Object.keys(ports)
    .map(Number)
    .filter((p) => ports[p]?.isVisible)
    .sort((a, b) => a - b);

  if (activePorts.length === 0) return null;

  return (
    <>
      {activePorts.map((portNum, index) => (
        <PortScreen
          key={portNum}
          portNumber={portNum}
          stackIndex={index}
          onClose={() => toggleScreenVisible(portNum)}
        />
      ))}
    </>
  );
}
