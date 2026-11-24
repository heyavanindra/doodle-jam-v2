'use client';

import Canvas from '@/features/canvas/components/canvas';
import { useParams } from 'next/navigation';

export default function RoomPage() {
  const params = useParams();
  const roomslug =
    typeof params?.roomslug === 'string'
      ? params.roomslug
      : Array.isArray(params?.roomslug)
        ? params.roomslug[0]
        : 'default';

  return (
    <main className="fixed inset-0 h-screen w-screen overflow-hidden bg-background">
      <Canvas roomSlug={roomslug} />
    </main>
  );
}
