'use client';

import {useEffect, useState} from 'react';
import {useMap} from '@vis.gl/react-google-maps';

type CircleProps = google.maps.CircleOptions;

export const Circle = (props: CircleProps) => {
  const [circle, setCircle] = useState<google.maps.Circle | null>(null);
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    // Create the circle instance and add it to the map
    const newCircle = new google.maps.Circle({...props, map});
    setCircle(newCircle);

    // Cleanup function to remove the circle from the map when the component unmounts
    return () => {
      newCircle.setMap(null);
    };
  }, [map, props]);

  useEffect(() => {
    if (!circle) return;

    // Update circle options when props change
    circle.setOptions(props);
  }, [circle, props]);

  return null;
};
