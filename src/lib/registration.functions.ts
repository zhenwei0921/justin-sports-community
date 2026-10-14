import { createServerFn } from '@tanstack/react-start';
import { registrationSchema } from './registration';

export const submitRegistration = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => registrationSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { website: _website, ...submission } = data;
    if (submission.sport !== 'taekwondo') {
      delete submission.participant_age;
      delete submission.programme;
    }
    const { error } = await supabaseAdmin.from('club_registrations').insert({
      ...submission,
      participant_age: submission.participant_age ?? null,
      programme: submission.programme ?? null,
    });
    if (error) return { success: false, message: 'Your registration could not be saved. Please try again.' };
    return { success: true, message: 'Your interest has been registered with JustIn Sports.' };
  });