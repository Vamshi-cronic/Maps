'use client';

import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';

import type { Dispatch, SetStateAction } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  Circle,
  useMapEvents,
  Popup,
} from 'react-leaflet';
import { type Coordinates } from '@/lib/location';
import type { DangerZone, TempZone } from '@/app/page';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';

import {
  PlusCircle,
  Lightbulb,
  Loader2,
  X,
  Save,
  Trash2,
} from 'lucide-react';
import type { LatLngExpression } from 'leaflet';
import { useEffect, memo } from 'react';

export interface MapViewProps {
  userLocation: Coordinates | null;
  dangerZones: DangerZone[];
  tempZone: TempZone | null;
  isAddingZone: boolean;
  isLoadingAiSuggestions: boolean;
  handleMapClick: (coords: Coordinates) => void;
  startAddingZone: () => void;
  cancelAddingZone: () => void;
  saveTempZone: () => void;
  handleGetAiSuggestions: () => void;
  setTempZone: Dispatch<SetStateAction<TempZone | null>>;
  removeDangerZone: (id: string) => void;
}

function UserMarker({ position }: { position: LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, 13);
  }, [position, map]);

  return (
    <Marker position={position} icon={new (require('leaflet')).DivIcon({
      className: 'user-marker-container',
      html: `<div class="relative"><div class="user-marker-pulse"></div><div class="user-marker-dot"></div></div>`
    })}>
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

const MapElements = memo(function MapElements({
  userLocation,
  dangerZones,
  tempZone,
  handleMapClick,
  removeDangerZone
}: {
  userLocation: Coordinates | null;
  dangerZones: DangerZone[];
  tempZone: TempZone | null;
  handleMapClick: (coords: Coordinates) => void;
  removeDangerZone: (id: string) => void;

}) {
  return (
    <>
      {userLocation && <UserMarker position={[userLocation.lat, userLocation.lng]} />}

      {dangerZones.map((zone) => (
        <Circle
          key={zone.id}
          center={[zone.lat, zone.lng]}
          radius={zone.radius}
          pathOptions={{ color: 'hsl(var(--accent))', fillColor: 'hsl(var(--accent))', fillOpacity: 0.3 }}
        >
          <Popup>
            <div className="flex flex-col gap-2 w-40">
              <p className="font-semibold text-base">Danger Zone</p>
              {zone.description && <p className="text-sm">{zone.description}</p>}
              <Button
                variant="destructive"
                size="sm"
                onClick={() => removeDangerZone(zone.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Remove
              </Button>
            </div>
          </Popup>
        </Circle>
      ))}

      {tempZone && (
         <Circle
          center={[tempZone.lat, tempZone.lng]}
          radius={tempZone.radius}
          pathOptions={{ color: 'hsl(var(--accent))', fillColor: 'hsl(var(--accent))', fillOpacity: 0.3 }}
        />
      )}

      <MapEvents onClick={handleMapClick} />
    </>
  )
});


function MapWrapper({ children }: { children: React.ReactNode }) {
  const mapCenter: LatLngExpression = [37.7749, -122.4194];

  return (
     <MapContainer
        center={mapCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {children}
    </MapContainer>
  )
}

export default function MapView({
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
  removeDangerZone,
}: MapViewProps) {
  
  return (
    <>
      <MapWrapper>
        <MapElements 
          userLocation={userLocation}
          dangerZones={dangerZones}
          tempZone={tempZone}
          handleMapClick={handleMapClick}
          removeDangerZone={removeDangerZone}
        />
      </MapWrapper>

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
    </>
  );
}
