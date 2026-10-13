CREATE TABLE public.club_registrations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
 email text NOT NULL CHECK (length(email) <= 255),
 phone text NOT NULL CHECK (length(phone) BETWEEN 6 AND 30),
 sport text NOT NULL CHECK (sport IN ('taekwondo','running','badminton','fitness')),
 participant_age integer CHECK (participant_age BETWEEN 5 AND 18),
 programme text CHECK (programme IN ('Basic','Poomsae','Kyorugi','Fitness')),
 notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
 consent boolean NOT NULL CHECK (consent = true)
);
GRANT ALL ON public.club_registrations TO service_role;
ALTER TABLE public.club_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Server only registrations" ON public.club_registrations FOR ALL TO service_role USING (true) WITH CHECK (true);