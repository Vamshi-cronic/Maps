'use server';

import {
  suggestDangerZones as suggestDangerZonesFlow,
  type SuggestDangerZonesInput,
  type SuggestDangerZonesOutput,
} from '@/ai/flows/suggest-danger-zones';

export async function suggestDangerZones(input: SuggestDangerZonesInput): Promise<SuggestDangerZonesOutput['dangerZones']> {
  try {
    const result = await suggestDangerZonesFlow(input);
    return result.dangerZones;
  } catch (error) {
    console.error('Error suggesting danger zones:', error);
    // In a real app, you might want to throw a more specific error
    // or return an object indicating failure.
    return [];
  }
}
