'use client';

import { APIProvider } from '@vis.gl/react-google-maps';
import { MapView } from '@/components/map-view';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { AlertTriangle } from 'lucide-react';

export function MapPage() {
  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="text-destructive" />
              Configuration Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              The Google Maps API key is missing. Please add{' '}
              <code className="bg-muted px-1 py-0.5 rounded-sm">
                NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
              </code>{' '}
              to your <code className="bg-muted px-1 py-0.5 rounded-sm">.env.local</code> file.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
      <MapView />
    </APIProvider>
  );
}
