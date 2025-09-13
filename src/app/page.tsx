'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { suggestDangerZones } from '@/app/actions';
import { haversineDistance, type Coordinates } from '@/lib/location';
import { useToast } from '@/hooks/use-toast';
import type { MapViewProps } from '@/components/map-view';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';


export type DangerZone = {
  id: string;
  lat: number;
  lng: number;
  radius: number;
  description?: string;
  isAiGenerated?: boolean;
};

export type TempZone = {
  lat: number;
  lng: number;
  radius: number;
};


export default function Home() {
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [dangerZones, setDangerZones] = useState<DangerZone[]>([]);
  const [tempZone, setTempZone] = useState<TempZone | null>(null);
  const [isAddingZone, setIsAddingZone] = useState(false);
  const [isInsideDangerZone, setIsInsideDangerZone] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [isLoadingAiSuggestions, setIsLoadingAiSuggestions] = useState(false);
  
  const { toast } = useToast();
  const alertTimerRef = useRef<NodeJS.Timeout | null>(null);


  const MapView = useMemo(
    () =>
      dynamic(() => import('@/components/map-view'), {
        loading: () => (
          <div className="flex h-screen w-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ),
        ssr: false,
      }),
    []
  );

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

  const removeDangerZone = (id: string) => {
    setDangerZones(dangerZones.filter((zone) => zone.id !== id));
    toast({
      title: 'Zone Removed',
      description: 'The danger zone has been removed from the map.',
    });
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
  
  const props: MapViewProps = {
    userLocation,
    dangerZones,
    tempZone,
    isAddingZone,
    isLoadingAiSuggestions,
    handleMapClick,
    startAddingZone,
    cancelAddingZone,
    saveTempZone,
    handleGetAiSuggestions,
    setTempZone,
    removeDangerZone
  };

  return (
    <div className="relative h-screen w-screen">
      <MapView {...props} />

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