'use server';

/**
 * @fileOverview A flow to suggest danger zones based on aggregated accident data and crime statistics.
 *
 * - suggestDangerZones - A function that suggests danger zones.
 * - SuggestDangerZonesInput - The input type for the suggestDangerZones function.
 * - SuggestDangerZonesOutput - The return type for the suggestDangerZones function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestDangerZonesInputSchema = z.object({
  userLocation: z
    .object({
      latitude: z.number().describe('The latitude of the user.'),
      longitude: z.number().describe('The longitude of the user.'),
    })
    .describe('The current location of the user.'),
  city: z.string().describe('The city the user is in.'),
});
export type SuggestDangerZonesInput = z.infer<typeof SuggestDangerZonesInputSchema>;

const SuggestDangerZonesOutputSchema = z.object({
  dangerZones: z
    .array(
      z.object({
        latitude: z.number().describe('The latitude of the danger zone.'),
        longitude: z.number().describe('The longitude of the danger zone.'),
        radius: z.number().describe('The radius of the danger zone in meters.'),
        description: z.string().describe('A description of why this area is a danger zone.'),
      })
    )
    .describe('A list of suggested danger zones.'),
});
export type SuggestDangerZonesOutput = z.infer<typeof SuggestDangerZonesOutputSchema>;

export async function suggestDangerZones(input: SuggestDangerZonesInput): Promise<SuggestDangerZonesOutput> {
  return suggestDangerZonesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestDangerZonesPrompt',
  input: {schema: SuggestDangerZonesInputSchema},
  output: {schema: SuggestDangerZonesOutputSchema},
  prompt: `You are an AI assistant that suggests potential danger zones in a city based on accident data and crime statistics.

  The user is currently located at: Latitude: {{{userLocation.latitude}}}, Longitude: {{{userLocation.longitude}}}.
  The city the user is in is: {{{city}}}.

  Suggest a few danger zones in the specified city, providing the latitude, longitude, radius (in meters), and a brief description of why each zone is considered dangerous.
  Consider high-accident areas, crime hotspots, and areas with poor visibility or other hazards.
  Format the output as a JSON array of danger zones.
  `,
});

const suggestDangerZonesFlow = ai.defineFlow(
  {
    name: 'suggestDangerZonesFlow',
    inputSchema: SuggestDangerZonesInputSchema,
    outputSchema: SuggestDangerZonesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
