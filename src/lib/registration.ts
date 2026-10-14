import { z } from 'zod';

export const registrationSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(100),
  email: z.string().trim().email('Please enter a valid email.').max(255),
  phone: z.string().trim().min(6, 'Please enter your phone number.').max(30).regex(/^[+\d\s()-]+$/, 'Please enter a valid phone number.'),
  sport: z.enum(['taekwondo', 'running', 'badminton', 'fitness', 'cycling']),
  participant_age: z.number().int().min(5).max(18).optional(),
  programme: z.enum(['Basic', 'Poomsae', 'Kyorugi', 'Fitness']).optional(),
  notes: z.string().trim().max(1000).default(''),
  consent: z.boolean().refine(value => value, 'Please agree to be contacted.'),
  website: z.string().max(0).default(''),
}).superRefine((data, context) => {
  if (data.sport === 'taekwondo' && data.participant_age === undefined) {
    context.addIssue({ code: 'custom', path: ['participant_age'], message: 'Please enter the participant’s age (5–18).' });
  }
});
export type Registration = z.infer<typeof registrationSchema>;