-- 1.0.4: tell the author when strangers pray for them, and let the server respect each user's reminder settings.

alter table public.profiles add column if not exists notif_prayed boolean not null default true;

-- Push text for "someone prayed for you", in every app language (keep in sync with daily-push copy style).
create or replace function public.prayed_push_text(p_locale text, p_n int, p_kind text, p_name text)
returns jsonb language sql immutable as $$
  with c as (select coalesce(j -> p_locale, j -> 'en') as m
             from (select '{"en": {"t1": "Someone just prayed for you 🤍", "b1": "A stranger made dua for you. You are not alone.", "tn": "{n} people have prayed for you 🤍", "bn": "Strangers around the world are making dua for you.", "j1": "Someone prayed for {name} 🤍", "jn": "{n} people have prayed for {name} 🤍", "jb": "May Allah have mercy on them."}, "ar": {"t1": "دعا لك أحدهم الآن 🤍", "b1": "غريبٌ دعا لك بظهر الغيب. لست وحدك.", "tn": "دعا لك {n} من الغرباء 🤍", "bn": "غرباء حول العالم يدعون لك بظهر الغيب.", "j1": "دعا أحدهم لـ{name} 🤍", "jn": "دعا {n} من الغرباء لـ{name} 🤍", "jb": "رحمه الله وغفر له."}, "ur": {"t1": "ابھی کسی نے آپ کے لیے دعا کی 🤍", "b1": "ایک اجنبی نے آپ کے لیے دعا کی۔ آپ اکیلے نہیں۔", "tn": "{n} لوگوں نے آپ کے لیے دعا کی 🤍", "bn": "دنیا بھر کے اجنبی آپ کے لیے دعا کر رہے ہیں۔", "j1": "کسی نے {name} کے لیے دعا کی 🤍", "jn": "{n} لوگوں نے {name} کے لیے دعا کی 🤍", "jb": "اللہ ان پر رحم فرمائے۔"}, "fa": {"t1": "همین حالا کسی برایت دعا کرد 🤍", "b1": "غریبه‌ای برایت دعا کرد. تنها نیستی.", "tn": "{n} نفر برایت دعا کردند 🤍", "bn": "غریبه‌هایی در سراسر جهان برایت دعا می‌کنند.", "j1": "کسی برای {name} دعا کرد 🤍", "jn": "{n} نفر برای {name} دعا کردند 🤍", "jb": "خدا رحمتش کند."}, "tr": {"t1": "Biri az önce senin için dua etti 🤍", "b1": "Bir yabancı senin için dua etti. Yalnız değilsin.", "tn": "{n} kişi senin için dua etti 🤍", "bn": "Dünyanın dört bir yanından yabancılar senin için dua ediyor.", "j1": "Biri {name} için dua etti 🤍", "jn": "{n} kişi {name} için dua etti 🤍", "jb": "Allah rahmet eylesin."}, "id": {"t1": "Seseorang baru saja mendoakanmu 🤍", "b1": "Seorang asing mendoakanmu. Kamu tidak sendiri.", "tn": "{n} orang telah mendoakanmu 🤍", "bn": "Orang-orang asing di seluruh dunia mendoakanmu.", "j1": "Seseorang mendoakan {name} 🤍", "jn": "{n} orang telah mendoakan {name} 🤍", "jb": "Semoga Allah merahmatinya."}, "ms": {"t1": "Seseorang baru sahaja mendoakan anda 🤍", "b1": "Seorang asing mendoakan anda. Anda tidak keseorangan.", "tn": "{n} orang telah mendoakan anda 🤍", "bn": "Orang asing di seluruh dunia mendoakan anda.", "j1": "Seseorang mendoakan {name} 🤍", "jn": "{n} orang telah mendoakan {name} 🤍", "jb": "Semoga Allah merahmatinya."}, "bn": {"t1": "এইমাত্র কেউ আপনার জন্য দোয়া করেছেন 🤍", "b1": "একজন অপরিচিত আপনার জন্য দোয়া করেছেন। আপনি একা নন।", "tn": "{n} জন আপনার জন্য দোয়া করেছেন 🤍", "bn": "বিশ্বজুড়ে অপরিচিতরা আপনার জন্য দোয়া করছেন।", "j1": "কেউ {name}-এর জন্য দোয়া করেছেন 🤍", "jn": "{n} জন {name}-এর জন্য দোয়া করেছেন 🤍", "jb": "আল্লাহ তাঁর প্রতি রহম করুন।"}, "fr": {"t1": "Quelqu’un vient de prier pour vous 🤍", "b1": "Un inconnu a fait une dua pour vous. Vous n’êtes pas seul.", "tn": "{n} personnes ont prié pour vous 🤍", "bn": "Des inconnus du monde entier font des duas pour vous.", "j1": "Quelqu’un a prié pour {name} 🤍", "jn": "{n} personnes ont prié pour {name} 🤍", "jb": "Qu’Allah lui fasse miséricorde."}, "de": {"t1": "Gerade hat jemand für dich gebetet 🤍", "b1": "Ein Fremder hat ein Bittgebet für dich gesprochen. Du bist nicht allein.", "tn": "{n} Menschen haben für dich gebetet 🤍", "bn": "Fremde auf der ganzen Welt beten für dich.", "j1": "Jemand hat für {name} gebetet 🤍", "jn": "{n} Menschen haben für {name} gebetet 🤍", "jb": "Möge Allah sich seiner erbarmen."}}'::jsonb as j) s)
  select case
    when p_kind = 'janazah' and coalesce(p_name, '') <> '' then jsonb_build_object(
      'title', replace(replace(m ->> (case when p_n = 1 then 'j1' else 'jn' end), '{n}', p_n::text), '{name}', p_name),
      'body', m ->> 'jb')
    else jsonb_build_object(
      'title', replace(m ->> (case when p_n = 1 then 't1' else 'tn' end), '{n}', p_n::text),
      'body', m ->> (case when p_n = 1 then 'b1' else 'bn' end))
  end from c;
$$;

-- Same as before, plus a push to the author at 1, 3, 10, 25, 50, 100, 250, 500 and 1000 prayers
-- (milestones, so nobody is flooded with notifications).
create or replace function public.mark_prayed(p_need uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c char(2);
  inserted int;
  n_count int;
  n_author uuid;
  n_kind text;
  n_name text;
  a_token text;
  a_locale text;
  a_on boolean;
  msg jsonb;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select country into c from profiles where id = uid;

  insert into prayers (need_id, user_id, country) values (p_need, uid, coalesce(c, 'XX'))
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted > 0 then
    update needs set prayed_count = prayed_count + 1 where id = p_need
      returning prayed_count, author_id, kind, deceased_name into n_count, n_author, n_kind, n_name;
    -- the author's "prayed for me" total
    update profiles set prayed_for_me = prayed_for_me + 1 where id = n_author;
    -- my totals and streak (a missed day resets it)
    update profiles set
      prayers_made = prayers_made + 1,
      streak = case
        when last_prayed_day = user_today(uid) then streak
        when last_prayed_day = user_today(uid) - 1 then streak + 1
        else 1 end,
      last_prayed_day = user_today(uid)
    where id = uid;

    -- Tell the author (never blocks the prayer itself).
    if n_author is not null and n_author <> uid and n_count in (1, 3, 10, 25, 50, 100, 250, 500, 1000) then
      begin
        select push_token, locale, notif_prayed into a_token, a_locale, a_on from profiles where id = n_author;
        if a_on and a_token is not null then
          msg := prayed_push_text(a_locale, n_count, n_kind, n_name);
          perform net.http_post(
            url := 'https://exp.host/--/api/v2/push/send',
            headers := '{"Content-Type":"application/json"}'::jsonb,
            body := jsonb_build_object('to', a_token, 'sound', 'default',
                                       'title', msg ->> 'title', 'body', msg ->> 'body',
                                       'data', jsonb_build_object('route', '/')));
        end if;
      exception when others then null;
      end;
    end if;
  end if;

  update assignments set prayed_at = coalesce(prayed_at, now())
  where user_id = uid and day = user_today(uid) and need_id = p_need;
end $$;
