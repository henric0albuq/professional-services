CREATE TABLE public.admin_invites (email text PRIMARY KEY CHECK (email = lower(trim(email)) AND email LIKE '%@%'), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, DELETE ON public.admin_invites TO authenticated;
GRANT ALL ON public.admin_invites TO service_role;
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read invites" ON public.admin_invites FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins add invites" ON public.admin_invites FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins remove invites" ON public.admin_invites FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.admin_invite_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE uid uuid;
BEGIN
  IF (SELECT count(*) FROM public.admin_invites) >= 5 THEN
    RAISE EXCEPTION 'Limite de 5 e-mails adicionais atingido';
  END IF;
  SELECT id INTO uid FROM auth.users WHERE lower(email) = NEW.email LIMIT 1;
  IF uid IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER admin_invite_guard BEFORE INSERT ON public.admin_invites FOR EACH ROW EXECUTE FUNCTION public.admin_invite_guard();

CREATE OR REPLACE FUNCTION public.admin_invite_revoke() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  DELETE FROM public.user_roles r USING auth.users u
   WHERE r.user_id = u.id AND r.role = 'admin' AND lower(u.email) = OLD.email AND u.id <> auth.uid();
  RETURN OLD;
END; $$;
CREATE TRIGGER admin_invite_revoke AFTER DELETE ON public.admin_invites FOR EACH ROW EXECUTE FUNCTION public.admin_invite_revoke();

CREATE OR REPLACE FUNCTION public.assign_first_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin')
     OR EXISTS (SELECT 1 FROM public.admin_invites WHERE email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_invite_guard(), public.admin_invite_revoke() FROM public, anon, authenticated;