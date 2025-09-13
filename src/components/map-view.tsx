'use client';

import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';

import { useState, useEffect, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  Circle,
  useMapEvents,
} from 'react-leaflet';
import { haversineDistance, type Coordinates } from '@/lib/location';
import { suggestDangerZones } from '@/app/actions';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import {
  AlertTriangle,
  PlusCircle,
  Lightbulb,
  Loader2,
  X,
  Save,
} from 'lucide-react';
import { Badge } from './ui/badge';
import type { LatLngExpression } from 'leaflet';

interface DangerZone extends Coordinates {
  id: string;
  radius: number;
  description?: string;
  isAiGenerated?: boolean;
}

interface TempZone extends Coordinates {
  radius: number;
}

function UserMarker({ position }: { position: LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, 13);
  }, [position, map]);

  return (
    <Marker position={position}>
       {/* Using a simple div for marker to avoid icon issues with leaflet in react. */}
       <div className="relative">
          <div className="user-marker-pulse"></div>
          <div className="user-marker-dot"></div>
        </div>
    </Marker>
  );
}

function MapEvents({ onClick }: { onClick: (c: Coordinates) => void }) {
  useMapEvents({
    click(e) {
      onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export function MapView() {
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [dangerZones, setDangerZones] = useState<DangerZone[]>([]);
  const [tempZone, setTempZone] = useState<TempZone | null>(null);
  const [isAddingZone, setIsAddingZone] = useState(false);
  const [isInsideDangerZone, setIsInsideDangerZone] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [isLoadingAiSuggestions, setIsLoadingAiSuggestions] = useState(false);
  const mapCenter: LatLngExpression = [37.7749, -122.4194];

  const { toast } = useToast();
  const alertTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      toast({
        variant: 'destructive',
        title: 'Geolocation not supported',
        description: 'Your browser does not support geolocation.',
      });
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(newLocation);
      },
      () => {
        toast({
          variant: 'destructive',
          title: 'Unable to retrieve your location',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [toast]);

  useEffect(() => {
    if (userLocation) {
      const inZone = dangerZones.some(
        (zone) =>
          haversineDistance(userLocation, { lat: zone.lat, lng: zone.lng }) <
          zone.radius
      );

      if (inZone && !isInsideDangerZone) {
        setIsInsideDangerZone(true);
        alertTimerRef.current = setTimeout(() => {
          setShowAlert(true);
        }, 30000);
      } else if (!inZone && isInsideDangerZone) {
        setIsInsideDangerZone(false);
        if (alertTimerRef.current) {
          clearTimeout(alertTimerRef.current);
          alertTimerRef.current = null;
        }
      }
    }
  }, [userLocation, dangerZones, isInsideDangerZone]);

  const handleMapClick = (coords: Coordinates) => {
    if (isAddingZone) {
      setTempZone({
        lat: coords.lat,
        lng: coords.lng,
        radius: 500,
      });
    }
  };

  const startAddingZone = () => {
    setIsAddingZone(true);
    setTempZone(null);
    toast({
      title: 'Add Danger Zone',
      description: 'Click on the map to place the center of the zone.',
    });
  };

  const cancelAddingZone = () => {
    setIsAddingZone(false);
    setTempZone(null);
  };

  const saveTempZone = () => {
    if (tempZone) {
      setDangerZones([
        ...dangerZones,
        { ...tempZone, id: new Date().toISOString() },
      ]);
      cancelAddingZone();
      toast({
        title: 'Success',
        description: 'New danger zone has been added.',
      });
    }
  };

  const handleGetAiSuggestions = async () => {
    if (!userLocation) {
      toast({
        variant: 'destructive',
        title: 'Location needed',
        description:
          'We need your location to suggest relevant danger zones.',
      });
      return;
    }
    setIsLoadingAiSuggestions(true);
    try {
      const suggestions = await suggestDangerZones({
        userLocation: {
          latitude: userLocation.lat,
          longitude: userLocation.lng,
        },
        city: 'San Francisco', // Hardcoded for demonstration
      });

      const newZones: DangerZone[] = suggestions.map((s) => ({
        id: `ai-${new Date().toISOString()}-${Math.random()}`,
        lat: s.latitude,
        lng: s.longitude,
        radius: s.radius,
        description: s.description,
        isAiGenerated: true,
      }));

      setDangerZones((prev) => [...prev, ...newZones]);
      toast({
        title: 'AI Suggestions Added',
        description: `${suggestions.length} new potential danger zones have been added to the map.`,
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'AI Error',
        description: 'Could not fetch suggestions.',
      });
    } finally {
      setIsLoadingAiSuggestions(false);
    }
  };

  return (
    <div className="relative h-screen w-screen">
      <MapContainer
        center={mapCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {userLocation && <UserMarker position={[userLocation.lat, userLocation.lng]} />}

        {dangerZones.map((zone) => (
          <Circle
            key={zone.id}
            center={[zone.lat, zone.lng]}
            radius={zone.radius}
            pathOptions={{ color: 'hsl(var(--accent))', fillColor: 'hsl(var(--accent))', fillOpacity: 0.3 }}
          />
        ))}

        {tempZone && (
           <Circle
            center={[tempZone.lat, tempZone.lng]}
            radius={tempZone.radius}
            pathOptions={{ color: 'hsl(var(--accent))', fillColor: 'hsl(var(--accent))', fillOpacity: 0.3 }}
          />
        )}
        
        <MapEvents onClick={handleMapClick} />
      </MapContainer>

      <Card className="absolute top-4 right-4 max-w-sm w-full z-[1000]">
        <CardHeader>
          <CardTitle>Controls</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!isAddingZone ? (
            <div className="flex gap-2">
              <Button onClick={startAddingZone} className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" /> Add Zone
              </Button>
              <Button
                onClick={handleGetAiSuggestions}
                disabled={isLoadingAiSuggestions}
                variant="secondary"
                className="w-full"
              >
                {isLoadingAiSuggestions ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Lightbulb className="mr-2 h-4 w-4" />
                )}
                Suggest
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {tempZone ? (
                <>
                  <div>
                    <label className="text-sm font-medium">Radius (meters)</label>
                    <Slider
                      value={[tempZone.radius]}
                      onValueChange={([val]) =>
                        setTempZone({ ...tempZone, radius: val })
                      }
                      min={100}
                      max={2000}
                      step={50}
                    />
                    <p className="text-sm text-muted-foreground text-center mt-1">
                      {tempZone.radius}m
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={saveTempZone} className="w-full">
                      <Save className="mr-2 h-4 w-4" /> Save Zone
                    </Button>
                    <Button
                      onClick={cancelAddingZone}
                      variant="outline"
                      size="icon"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-center text-muted-foreground p-4 bg-secondary rounded-md">
                    Click on the map to place your danger zone.
                  </p>
                  <Button onClick={cancelAddingZone} variant="outline" className="w-full">
                    Cancel
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      
      {isInsideDangerZone && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000]">
            <Badge variant="destructive" className="text-base py-2 px-4 shadow-lg animate-pulse">
                <AlertTriangle className="mr-2 h-5 w-5"/>
                You are in a danger zone!
            </Badge>
        </div>
      )}

      {!userLocation && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-[1001]">
          <div className="flex items-center gap-2 text-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Getting your location...</span>
          </div>
        </div>
      )}

      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-accent">
              <AlertTriangle className="h-6 w-6" />
              Danger Zone Alert!
            </AlertDialogTitle>
            <AlertDialogDescription>
              You have been in a designated danger zone for over 30 seconds.
              Please be aware of your surroundings and proceed with caution.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              className="bg-accent hover:bg-accent/90 text-accent-foreground"
              onClick={() => setShowAlert(false)}
            >
              Dismiss
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
