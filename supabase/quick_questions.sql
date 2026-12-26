-- تحدي توب 10: ثمانية أسئلة سريعة فقط.
-- شغّل هذا الملف كاملًا مرة واحدة من Supabase SQL Editor.
-- بعد التنفيذ ستكون هذه الأسئلة الثمانية فقط هي الأسئلة المفعّلة.

begin;

create table if not exists public.quick_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  aliases text not null default '',
  hint text not null default '',
  explanation text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.quick_questions
  add column if not exists aliases text not null default '',
  add column if not exists hint text not null default '',
  add column if not exists explanation text not null default '',
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now();

alter table public.quick_questions enable row level security;

insert into public.quick_questions
  (id, question, answer, aliases, hint, explanation, is_active)
values
  ('10000000-0000-4000-8000-000000000001', 'ما أعلى قمة جبلية في العالم فوق مستوى سطح البحر؟', 'إيفرست', 'جبل إيفرست|قمة إيفرست|Everest|Mount Everest', 'تقع في سلسلة جبال الهيمالايا.', 'إيفرست هي القمة الأعلى فوق مستوى سطح البحر.', true),
  ('10000000-0000-4000-8000-000000000002', 'ما أكبر دولة في العالم من حيث المساحة؟', 'روسيا', 'الاتحاد الروسي|Russia|Russian Federation', 'تمتد أراضيها في قارتي أوروبا وآسيا.', 'روسيا هي الدولة الأكبر مساحةً في العالم.', true),
  ('10000000-0000-4000-8000-000000000003', 'ما أكبر محيط في العالم من حيث المساحة؟', 'المحيط الهادئ', 'الهادئ|الباسيفيكي|Pacific|Pacific Ocean', 'يقع بين آسيا وأستراليا والأمريكيتين.', 'المحيط الهادئ هو أكبر محيطات العالم مساحةً.', true),
  ('10000000-0000-4000-8000-000000000004', 'ما أكبر كوكب في المجموعة الشمسية؟', 'المشتري', 'جوبيتر|Jupiter', 'كوكب عملاق غازي واسمه بالإنجليزية Jupiter.', 'المشتري هو أكبر كواكب المجموعة الشمسية.', true),
  ('10000000-0000-4000-8000-000000000005', 'ما أكبر حيوان حي معروف على وجه الأرض؟', 'الحوت الأزرق', 'الحوت الازرق|Blue Whale', 'يعيش في المحيطات ويُعد أضخم من الحيوانات البرية.', 'الحوت الأزرق هو أكبر حيوان حي معروف.', true),
  ('10000000-0000-4000-8000-000000000006', 'ما أكبر قارة في العالم من حيث المساحة؟', 'آسيا', 'قارة آسيا|Asia', 'تضم دولًا مثل الصين والهند.', 'آسيا هي أكبر قارات العالم مساحةً.', true),
  ('10000000-0000-4000-8000-000000000007', 'ما أكبر صحراء حارة في العالم؟', 'الصحراء الكبرى', 'الصحراء الكبرى في أفريقيا|Sahara|Sahara Desert', 'تقع في شمال قارة أفريقيا.', 'الصحراء الكبرى هي أكبر صحراء حارة في العالم.', true),
  ('10000000-0000-4000-8000-000000000008', 'ما أكبر دولة عربية من حيث المساحة؟', 'الجزائر', 'الجمهورية الجزائرية|Algeria', 'تقع في شمال أفريقيا.', 'الجزائر هي أكبر دولة عربية مساحةً.', true)
on conflict (id) do update set
  question = excluded.question,
  answer = excluded.answer,
  aliases = excluded.aliases,
  hint = excluded.hint,
  explanation = excluded.explanation,
  is_active = true;

-- إيقاف أي أسئلة قديمة أو إضافية، حتى يبقى البنك 8 أسئلة فقط.
update public.quick_questions
set is_active = (id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000006',
  '10000000-0000-4000-8000-000000000007',
  '10000000-0000-4000-8000-000000000008'
));

commit;

-- يفترض أن يعرض الاستعلام التالي العدد 8.
select count(*) as active_quick_questions
from public.quick_questions
where is_active = true;
