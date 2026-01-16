'use server';

/**
 * @fileOverview An AI agent that provides intelligent check-in reminders based on user activity patterns.
 *
 * - intelligentCheckinReminder - A function that determines the optimal time for a check-in reminder.
 * - IntelligentCheckinReminderInput - The input type for the intelligentCheckinReminder function.
 * - IntelligentCheckinReminderOutput - The return type for the intelligentCheckinReminder function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentCheckinReminderInputSchema = z.object({
  pastActivityData: z.string().describe('A JSON string containing the user\'s past activity data, including timestamps and activity types.'),
  userPreferences: z.string().describe('A JSON string containing the user\'s preferences for check-in times and notification methods.'),
});
export type IntelligentCheckinReminderInput = z.infer<typeof IntelligentCheckinReminderInputSchema>;

const IntelligentCheckinReminderOutputSchema = z.object({
  optimalReminderTime: z.string().describe('The optimal time for the check-in reminder, in ISO 8601 format (e.g., \'2024-01-01T20:30:00Z\').'),
  reasoning: z.string().describe('The AI agent\'s reasoning for selecting the optimal reminder time.'),
});
export type IntelligentCheckinReminderOutput = z.infer<typeof IntelligentCheckinReminderOutputSchema>;

export async function intelligentCheckinReminder(input: IntelligentCheckinReminderInput): Promise<IntelligentCheckinReminderOutput> {
  return intelligentCheckinReminderFlow(input);
}

const prompt = ai.definePrompt({
  name: 'intelligentCheckinReminderPrompt',
  input: {schema: IntelligentCheckinReminderInputSchema},
  output: {schema: IntelligentCheckinReminderOutputSchema},
  prompt: `You are an AI assistant designed to determine the optimal time for a user to receive a daily check-in reminder, based on their past activity patterns and preferences.

  Analyze the provided past activity data and user preferences to identify patterns and suggest a reminder time that maximizes the likelihood of the user completing their check-in.

  Past Activity Data: {{{pastActivityData}}}
  User Preferences: {{{userPreferences}}}

  Consider factors such as:
  - Times when the user is most active.
  - Days of the week when the user is most consistent with their activities.
  - The user's preferred notification methods.
  - Any specific times the user has indicated they do not want to be reminded.

  Reason your choice step by step, then set the optimalReminderTime field in ISO 8601 format. Include the reasoning in the output field. Make sure the ISO 8601 time includes the time zone.
  `,
});

const intelligentCheckinReminderFlow = ai.defineFlow(
  {
    name: 'intelligentCheckinReminderFlow',
    inputSchema: IntelligentCheckinReminderInputSchema,
    outputSchema: IntelligentCheckinReminderOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
