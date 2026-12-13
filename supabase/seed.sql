-- Kadr demo data. Run once on a new project.
-- Accounts use the password "kadr-demo-2026" and the sign-in of the email provider.
-- Google sign-in is the normal path. These rows make the Feed, Directory and
-- Projects readable on a fresh database.

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
values
  ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ada@kadr.demo', extensions.crypt('kadr-demo-2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Adaeze Okafor"}', now(), now(), '', '', '', ''),
  ('22222222-2222-4222-8222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'tunde@kadr.demo', extensions.crypt('kadr-demo-2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Tunde Bello"}', now(), now(), '', '', '', ''),
  ('33333333-3333-4333-8333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'kwame@kadr.demo', extensions.crypt('kadr-demo-2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Kwame Mensah"}', now(), now(), '', '', '', ''),
  ('44444444-4444-4444-8444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'zara@kadr.demo', extensions.crypt('kadr-demo-2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Zara Studio"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
values
  (gen_random_uuid(), '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '{"sub":"11111111-1111-4111-8111-111111111111","email":"ada@kadr.demo"}', 'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', '{"sub":"22222222-2222-4222-8222-222222222222","email":"tunde@kadr.demo"}', 'email', now(), now(), now()),
  (gen_random_uuid(), '33333333-3333-4333-8333-333333333333', '33333333-3333-4333-8333-333333333333', '{"sub":"33333333-3333-4333-8333-333333333333","email":"kwame@kadr.demo"}', 'email', now(), now(), now()),
  (gen_random_uuid(), '44444444-4444-4444-8444-444444444444', '44444444-4444-4444-8444-444444444444', '{"sub":"44444444-4444-4444-8444-444444444444","email":"zara@kadr.demo"}', 'email', now(), now(), now())
on conflict do nothing;

insert into public.profiles (
  id, handle, display_name, role, affiliation, city, open_to_work, work_tags,
  contact_url, bio, onboarded_at, created_at
)
values
  ('11111111-1111-4111-8111-111111111111', 'adaeze', 'Adaeze Okafor', 'architect', 'Okafor Atelier', 'Lagos', false, '{}',
   'https://adaeze.example.com', 'Working on climate-first housing in Lagos.', now() - interval '40 days', now() - interval '40 days'),
  ('22222222-2222-4222-8222-222222222222', 'tunde', 'Tunde Bello', 'student', 'University of Lagos', 'Lagos', true, '{siwes,nysc}',
   'https://tunde.example.com', 'Final year. Massing and timber.', now() - interval '30 days', now() - interval '30 days'),
  ('33333333-3333-4333-8333-333333333333', 'kwame', 'Kwame Mensah', 'visualiser', 'Mensah Visuals', 'Accra', true, '{freelance}',
   'https://kwame.example.com', 'Models and renders for small studios.', now() - interval '25 days', now() - interval '25 days'),
  ('44444444-4444-4444-8444-444444444444', 'zara_studio', 'Zara Studio', 'studio', 'Zara Studio', 'Abuja', false, '{}',
   'https://zara.example.com', 'A two-person studio. Public work and process.', now() - interval '20 days', now() - interval '20 days')
on conflict (id) do nothing;

insert into public.projects (
  id, owner_id, slug, title, summary, privacy, pinned_rank, created_at, updated_at
)
values
  ('a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'court-house', 'Court House', 'A small courtyard house in Ibadan. Climate first.', 'public', 1, now() - interval '20 days', now() - interval '2 days'),
  ('a2222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', 'market-pavilion', 'Market Pavilion', 'Thesis project. A timber pavilion for a Lagos market.', 'public', null, now() - interval '12 days', now() - interval '5 days'),
  ('a3333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', 'library-fit-out', 'Library Fit-out', 'Reading room for a school in Abuja. Private to signed-in readers.', 'profile_only', null, now() - interval '9 days', now() - interval '4 days')
on conflict (id) do nothing;

insert into public.updates (id, project_id, author_id, caption, published_at, created_at)
values
  ('b1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'First massing pass. Two courts, one roof.', now() - interval '9 days', now() - interval '9 days'),
  ('b1111111-1111-4111-8111-222222222222', 'a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Section B-B through the courtyard.', now() - interval '2 days', now() - interval '2 days'),
  ('b2222222-2222-4222-8222-222222222222', 'a2222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', 'Timber frame study. Learning the joint.', now() - interval '5 days', now() - interval '5 days'),
  ('b3333333-3333-4333-8333-333333333333', 'a3333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', 'Reading room, before the shelves.', now() - interval '4 days', now() - interval '4 days')
on conflict (id) do nothing;

insert into public.images (update_id, position, key_thumb, key_standard, key_zoom, bytes, medium, caption, width, height)
values
  ('b1111111-1111-4111-8111-111111111111', 0, '/seed/massing.jpg', '/seed/massing.jpg', null, 120000, 'physical_model', 'Massing model, 1:200', 1400, 1050),
  ('b1111111-1111-4111-8111-111111111111', 1, '/seed/sketch.jpg', '/seed/sketch.jpg', '/seed/sketch.jpg', 90000, 'hand_drawn', 'Concept, week 1', 1400, 1050),
  ('b1111111-1111-4111-8111-222222222222', 0, '/seed/section.jpg', '/seed/section.jpg', '/seed/section.jpg', 140000, 'cad_bim', 'Section B-B', 1400, 1050),
  ('b2222222-2222-4222-8222-222222222222', 0, '/seed/site.jpg', '/seed/site.jpg', null, 150000, 'site_photo', 'North elevation, week 6', 1400, 1050),
  ('b3333333-3333-4333-8333-333333333333', 0, '/seed/render.jpg', '/seed/render.jpg', null, 160000, 'render_3d', 'Street view at dusk', 1400, 1050);

insert into public.critiques (id, update_id, author_id, body, lens, created_at)
values
  ('c1111111-1111-4111-8111-111111111111', 'b1111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'The second court feels tight against the site edge. Push it 600 mm and the entry reads better.', 'spatial_flow', now() - interval '8 days'),
  ('c1111111-1111-4111-8111-222222222222', 'b1111111-1111-4111-8111-222222222222', '33333333-3333-4333-8333-333333333333', 'Good shading. Show the wall build-up in the next Update.', 'tectonics', now() - interval '1 day')
on conflict (id) do nothing;

insert into public.follows (follower_id, followee_id)
values
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111'),
  ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')
on conflict do nothing;

insert into public.likes (user_id, update_id)
values
  ('22222222-2222-4222-8222-222222222222', 'b1111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'b1111111-1111-4111-8111-222222222222')
on conflict do nothing;
