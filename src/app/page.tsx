'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const MapView = useMemo(
    () =>
      dynamic(() => import('@/components/map-view').then((mod) => mod.MapView), {
        loading: () => (
          <div className="flex h-screen w-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ),
        ssr: false,
      }),
    []
  );

  return <MapView />;
}
