-- Owner moderation: an owner screen in the app, push alerts on reports, and the abuse word list
-- enforced in the database too (same list as src/lib/abuse.ts, generated from one source).
-- The owner code itself is never stored here; only its bcrypt hash is inserted separately.

create or replace function public.has_abuse(t text)
returns boolean language sql immutable as $fn$
  select t is not null and regexp_replace(normalize(t, NFKC), '[\u064B-\u065F\u0670\u0640]', '', 'g')
    ~* '(^|[^[:alpha:]])(وال|بال|ال|يا|و)?((শুয়োরের\s+বাচ্চা|কুত্তার\s+বাচ্চা|لعنة\s+الله\s+عليك|ابن\s+الشرموطة|ابن\s+الشرموطه|kuss\s+ummak|ابن\s+القحبة|الله\s+يلعنك|ابن\s+الحرام|ابن\s+القحبه|کتے\s+کا\s+بچہ|হারামজাদা|يلعن\s+دينك|يلعن\s+ابوك|ابن\s+الكلب|بھوسڑی\s+کے|ابن\s+الزنا|sharmouta|হারামজাদি|مادرجنده|حرومزاده|kos\s+omak|يلعن\s+امك|ابن\s+حرام|schlampe|حرامزادے|sharmota|مادر\s+چود|bhosdike|يا\s+حيوان|يا\s+زباله|يا\s+زبالة|حرامزادہ|يا\s+حمار|kosomak|ابن\s+كلب|chutiya|بہن\s+چود|pukimak|تف\s+عليك|مادرچود|كس\s+اختك|يا\s+كلب|jembut|منيوكه|شرموطة|kontol|متناكة|siktir|بھوسڑی|متناكه|ficken|كس\s+امك|شرموطه|منيوكة|বেশ্যা|bhosdi|گاییدم|wanker|بہنچود|chutia|prick|کس\s+کش|pepek|fotze|huren|putes|منيوك|شرموط|চুদির|memek|کمینی|merde|pussy|চুদিস|fickt|gandu|چوتیا|khara|متناك|খানকি|randi|گانڈو|dick|twat|slag|ديوث|قحبه|মাগি|kill|قحبة|fick|انيك|hure|puki|pute|کسکش|جنده|চুদা|کصکش|نيكك|5ara|رنڈی|চুদি|طيزك|كسمك|عرصه|চুদব|bsdk|کونی|عرصة|کیرم|চোদা|لوطي|ينيك|göt|a7a|کتی|کیر|خرا|amk|ntm|زبك|sik|خرة|عرص|كسك|خول|fag|تفو|piç|fdp|نيك|خره|زبي|طيز|oç|زب|كس)([^[:alpha:]]|$)|(missgeburt|motherfuck|behenchod|madarchod|arschloch|hurensohn|douchebag|haramzad|bajingan|bhenchod|connasse|pezevenk|dickhead|asshole|bollock|sikerim|wichser|ngentot|sikeyim|bangsat|scheiss|pelacur|jackass|bastard|keparat|connard|jancuk|lancau|bhosda|orospu|bâtard|putain|nigger|scheiß|batard|jancok|retard|yarrak|salope|faggot|yarak|bitch|kahpe|sikik|nique|whore|nigga|encul|amina|amına|wank|shit|slut|cunt|ibne|fuck))';
$fn$;

-- Block abusive words in new duas and thank-you notes, whatever app version sent them.
create or replace function public.needs_no_abuse()
returns trigger language plpgsql as $$
begin
  if has_abuse(new.body) or has_abuse(new.answered_note)
     or has_abuse(new.first_name) or has_abuse(new.deceased_name) then
    raise exception 'abuse' using errcode = 'check_violation';
  end if;
  return new;
end $$;
drop trigger if exists needs_no_abuse on public.needs;
create trigger needs_no_abuse before insert or update of body, answered_note, first_name, deceased_name
  on public.needs for each row execute function public.needs_no_abuse();

-- ───────────── Owner (moderator) access ─────────────
alter table public.profiles add column if not exists is_admin boolean not null default false;

create table if not exists public.app_secrets (key text primary key, value text not null);
alter table public.app_secrets enable row level security; -- no policies: only security definer functions read it
revoke all on public.app_secrets from public, anon, authenticated;

-- Unlocks the owner screen on the caller's account when the owner code is right.
create or replace function public.claim_owner(p_code text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if auth.uid() is null then return false; end if;
  select value into h from app_secrets where key = 'owner_code';
  if h is null or extensions.crypt(upper(trim(p_code)), h) <> h then return false; end if;
  update profiles set is_admin = true where id = auth.uid();
  return true;
end $$;

create or replace function public.am_i_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

-- p_view: 'reported' (anything reported, newest report first) or 'latest' (newest posts, hidden included).
create or replace function public.owner_needs(p_view text default 'reported')
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not am_i_owner() then raise exception 'not allowed'; end if;
  return coalesce((
    select json_agg(row_to_json(x)) from (
      select n.id, n.kind, n.body, n.answered_note, n.first_name, n.deceased_name, n.country, n.lang,
             n.status, n.hidden, n.report_count, n.prayed_count, n.created_at,
             (select string_agg(distinct r.reason, ', ') from reports r where r.need_id = n.id) as reasons,
             (select max(r.created_at) from reports r where r.need_id = n.id) as last_report,
             (select count(*) from needs m where m.author_id = n.author_id) as author_posts,
             (select is_admin from profiles p where p.id = n.author_id) as by_owner
      from needs n
      where (p_view = 'latest') or (n.report_count > 0)
      order by case when p_view = 'latest' then n.created_at
                    else coalesce((select max(r.created_at) from reports r where r.need_id = n.id), n.created_at) end desc
      limit 100
    ) x), '[]'::json);
end $$;

-- Hide or restore one post. Restoring clears its reports.
create or replace function public.owner_set_hidden(p_need uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not am_i_owner() then raise exception 'not allowed'; end if;
  if p_hidden then
    update needs set hidden = true where id = p_need;
  else
    delete from reports where need_id = p_need;
    update needs set hidden = false, report_count = 0 where id = p_need;
  end if;
end $$;

-- Ban the author of a post: deletes their account and everything they wrote.
create or replace function public.owner_ban_author(p_need uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
declare a uuid;
begin
  if not am_i_owner() then raise exception 'not allowed'; end if;
  select author_id into a from needs where id = p_need;
  if a is null then return; end if;
  if (select is_admin from profiles where id = a) then raise exception 'cannot ban an owner'; end if;
  delete from auth.users where id = a;
end $$;

revoke all on function public.claim_owner(text), public.am_i_owner(), public.owner_needs(text),
  public.owner_set_hidden(uuid, boolean), public.owner_ban_author(uuid) from public, anon;
grant execute on function public.claim_owner(text), public.am_i_owner(), public.owner_needs(text),
  public.owner_set_hidden(uuid, boolean), public.owner_ban_author(uuid) to authenticated;

-- ───────────── Reports: push alert to the owner on the first report ─────────────
create or replace function public.report_need(p_need uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare rc int; msgs jsonb;
begin
  insert into reports (need_id, user_id, reason) values (p_need, auth.uid(), p_reason)
  on conflict do nothing;
  if found then
    -- Three independent reports hide a need until a moderator reviews it.
    update needs set report_count = report_count + 1,
                     hidden = (report_count + 1) >= 3
    where id = p_need
    returning report_count into rc;
    if rc = 1 then
      select jsonb_agg(jsonb_build_object(
               'to', p.push_token, 'sound', 'default',
               'title', 'Bil-Ghayb: a dua was reported',
               'body', left((select body from needs where id = p_need), 120),
               'data', jsonb_build_object('screen', 'moderator')))
        into msgs
        from profiles p where p.is_admin and p.push_token is not null;
      if msgs is not null then
        begin
          perform net.http_post(url := 'https://exp.host/--/api/v2/push/send',
                                headers := '{"Content-Type":"application/json"}'::jsonb,
                                body := msgs);
        exception when others then null; -- an alert must never block a report
        end;
      end if;
    end if;
  end if;
  -- Swap today's person if the reporter was assigned this need.
  delete from assignments where user_id = auth.uid() and need_id = p_need and day = user_today(auth.uid());
end $$;
