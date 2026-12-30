CREATE TYPE public.app_role AS ENUM ('admin', 'agent', 'employee');
CREATE TABLE public.user_roles (user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL, role public.app_role NOT NULL, PRIMARY KEY (user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE TABLE public.ai_report_requests (user_id uuid PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz);
GRANT SELECT ON public.ai_report_requests TO authenticated;
GRANT ALL ON public.ai_report_requests TO service_role;
ALTER TABLE public.ai_report_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own report request" ON public.ai_report_requests FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.claim_ai_report() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
INSERT INTO public.ai_report_requests(user_id) VALUES(auth.uid()) ON CONFLICT(user_id) DO UPDATE SET started_at = now(), finished_at = NULL WHERE ai_report_requests.finished_at IS NOT NULL AND ai_report_requests.started_at < now() - interval '30 seconds';
RETURN FOUND;
END; $$;
CREATE FUNCTION public.finish_ai_report() RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ UPDATE public.ai_report_requests SET finished_at = now() WHERE user_id = auth.uid(); $$;
REVOKE ALL ON FUNCTION public.claim_ai_report() FROM public, anon;
REVOKE ALL ON FUNCTION public.finish_ai_report() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_ai_report(), public.finish_ai_report() TO authenticated, service_role;