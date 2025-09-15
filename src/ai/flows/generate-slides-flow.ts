'use server';
/**
 * @fileOverview A flow to generate presentation slides from a PowerPoint file.
 *
 * - generateSlides - A function that takes a presentation file as a data URI and returns slide data.
 * - GenerateSlidesInput - The input type for the generateSlides function.
 * - GenerateSlidesOutput - The return type for the generateSlides function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const SlideSchema = z.object({
  id: z.string().describe('A unique identifier for the slide, e.g., "slide-1".'),
  description: z.string().describe('A brief, one-sentence description of the slide content.'),
  imageHint: z.string().describe('Two or three keywords for an AI image generator to create a relevant image for this slide.'),
});

const GenerateSlidesInputSchema = z.object({
  presentationDataUri: z
    .string()
    .describe(
      "A PowerPoint presentation file, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type GenerateSlidesInput = z.infer<typeof GenerateSlidesInputSchema>;

const GenerateSlidesOutputSchema = z.object({
  slides: z.array(SlideSchema),
});
export type GenerateSlidesOutput = z.infer<typeof GenerateSlidesOutputSchema>;

export async function generateSlides(input: GenerateSlidesInput): Promise<GenerateSlidesOutput> {
  return await generateSlidesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSlidesPrompt',
  input: {schema: GenerateSlidesInputSchema},
  output: {schema: GenerateSlidesOutputSchema},
  prompt: `You are a presentation analysis expert. Your task is to analyze the provided presentation file and extract the key information for each slide.

For each slide in the presentation, provide a unique ID, a concise one-sentence description of its content, and a 2-3 word hint for an AI image generator.

Presentation File: {{media url=presentationDataUri}}`,
});

const generateSlidesFlow = ai.defineFlow(
  {
    name: 'generateSlidesFlow',
    inputSchema: GenerateSlidesInputSchema,
    outputSchema: GenerateSlidesOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to generate slides from presentation.');
    }
    return output;
  }
);
