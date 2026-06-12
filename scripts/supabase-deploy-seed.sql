begin;

create extension if not exists pgcrypto;

-- 1) Realtime chat table for pool discussions
create table if not exists public.pool_messages (
  id uuid primary key default gen_random_uuid(),
  pool_id text not null references public.pools(id) on delete cascade,
  sender_name text not null,
  message_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_pool_messages_pool_id on public.pool_messages(pool_id);
create index if not exists idx_pool_messages_created_at on public.pool_messages(created_at desc);

-- 2) Ensure pools table has all deployment fields used by frontend/backend
alter table public.pools add column if not exists title text;
alter table public.pools add column if not exists category text;
alter table public.pools add column if not exists source_shop text;
alter table public.pools add column if not exists retail_price integer;
alter table public.pools add column if not exists birge_price integer;
alter table public.pools add column if not exists landed_cost_kzt integer;
alter table public.pools add column if not exists current_count integer;
alter table public.pools add column if not exists target_moq integer;
alter table public.pools add column if not exists discount integer;
alter table public.pools add column if not exists status text;
alter table public.pools add column if not exists image_url text;
alter table public.pools add column if not exists created_at timestamptz default now();

-- Clean previous seeded rows for these categories before re-seeding
delete from public.pools
where category in (
  'Электроника', 'Красота', 'Одежда', 'Гейминг',
  'Обувь', 'Аксессуары', 'ТВ и аудио', 'Бытовая техника'
);

with category_templates as (
  select * from (values
    -- Электроника (Kaspi/Sulpak)
    ('Электроника', 'Sulpak',  'iPhone 15 Pro Max',           'iphone smartphone',            520000, 760000),
    ('Электроника', 'Sulpak',  'Samsung Galaxy S24 Ultra',    'samsung smartphone',           450000, 690000),
    ('Электроника', 'Sulpak',  'MacBook Air M3 15',           'macbook laptop',               640000, 920000),
    ('Электроника', 'Kaspi.kz','Xiaomi 14',                   'android smartphone',           280000, 490000),
    ('Электроника', 'Sulpak',  'iPad Pro 12.9',               'tablet ipad',                  420000, 760000),
    ('Электроника', 'Kaspi.kz','Apple Watch Series 9',        'smartwatch wearable',          180000, 340000),

    -- Красота (Kaspi/Sulpak)
    ('Красота',     'Kaspi.kz','Dyson Airwrap',               'dyson airwrap hair',           290000, 360000),
    ('Красота',     'Kaspi.kz','Dyson Supersonic',            'hair dryer beauty',            220000, 300000),
    ('Красота',     'Kaspi.kz','Foreo Luna 4',                'skincare device',               85000, 165000),
    ('Красота',     'Sulpak',  'Philips Lumea Prestige',      'beauty epilator',              185000, 340000),
    ('Красота',     'Sulpak',  'Braun Silk-epil',             'epilator beauty',               65000, 130000),
    ('Красота',     'Kaspi.kz','GHD Platinum Styler',         'hair straightener',            120000, 230000),

    -- Одежда (Farfetch)
    ('Одежда',      'Farfetch','Maison Margiela Hoodie',      'hoodie fashion streetwear',    180000, 380000),
    ('Одежда',      'Farfetch','Balenciaga Oversize Tee',     'designer tshirt',              150000, 320000),
    ('Одежда',      'Farfetch','Off-White Sweatshirt',        'streetwear sweatshirt',        160000, 340000),
    ('Одежда',      'Farfetch','Fear of God Essentials',      'minimal hoodie',                95000, 190000),
    ('Одежда',      'Farfetch','Palm Angels Track Jacket',    'track jacket fashion',         190000, 360000),
    ('Одежда',      'Farfetch','Stone Island Overshirt',      'overshirt menswear',           210000, 420000),

    -- Гейминг (Kaspi/Sulpak)
    ('Гейминг',     'Kaspi.kz','PlayStation 5 Slim',          'playstation console',          230000, 360000),
    ('Гейминг',     'Sulpak',  'Xbox Series X',               'xbox console',                 240000, 390000),
    ('Гейминг',     'Kaspi.kz','Nintendo Switch OLED',        'nintendo switch',              150000, 260000),
    ('Гейминг',     'Sulpak',  'Meta Quest 3',                'vr headset gaming',            280000, 480000),
    ('Гейминг',     'Kaspi.kz','DualSense Edge',              'game controller',              105000, 180000),
    ('Гейминг',     'Sulpak',  'ASUS ROG Ally',               'handheld gaming',              290000, 470000),

    -- Обувь (Farfetch)
    ('Обувь',       'Farfetch','Balenciaga Cargo Sneakers',   'luxury sneakers',              320000, 620000),
    ('Обувь',       'Farfetch','New Balance 9060',            'new balance sneakers',         120000, 260000),
    ('Обувь',       'Farfetch','Nike Air Jordan 1',           'jordan sneakers',              140000, 310000),
    ('Обувь',       'Farfetch','Adidas Samba OG',             'adidas samba',                  85000, 190000),
    ('Обувь',       'Farfetch','Alexander McQueen Oversized', 'designer sneakers',            260000, 480000),
    ('Обувь',       'Farfetch','Maison Margiela Replica',     'replica sneakers',             210000, 420000),

    -- Аксессуары (Farfetch)
    ('Аксессуары',  'Farfetch','Jacquemus Le Chiquito',       'luxury bag',                   250000, 520000),
    ('Аксессуары',  'Farfetch','Ray-Ban Wayfarer',            'sunglasses fashion',            65000, 180000),
    ('Аксессуары',  'Farfetch','Prada Re-Nylon Bag',          'prada bag',                    420000, 760000),
    ('Аксессуары',  'Farfetch','Gucci GG Belt',               'luxury belt',                  170000, 330000),
    ('Аксессуары',  'Farfetch','Celine Triomphe Wallet',      'wallet luxury',                190000, 360000),
    ('Аксессуары',  'Farfetch','Bottega Veneta Cassette',     'designer handbag',             520000, 950000),

    -- ТВ и аудио (Kaspi/Sulpak)
    ('ТВ и аудио',  'Sulpak',  'LG OLED C3 55',               'oled tv',                      520000, 890000),
    ('ТВ и аудио',  'Sulpak',  'Sony BRAVIA XR 65',           'sony tv',                      680000,1200000),
    ('ТВ и аудио',  'Kaspi.kz','Samsung QLED Q80 55',         'qled tv',                      440000, 760000),
    ('ТВ и аудио',  'Kaspi.kz','JBL PartyBox 310',            'party speaker',                180000, 310000),
    ('ТВ и аудио',  'Sulpak',  'Sonos Arc Soundbar',          'soundbar',                     420000, 740000),
    ('ТВ и аудио',  'Kaspi.kz','Marshall Stanmore III',       'speaker audio',                160000, 300000),

    -- Бытовая техника (Kaspi/Sulpak)
    ('Бытовая техника','Kaspi.kz','Xiaomi Robot Vacuum X10+', 'robot vacuum',                 180000, 330000),
    ('Бытовая техника','Kaspi.kz','DeLonghi Magnifica Evo',   'coffee machine',               210000, 390000),
    ('Бытовая техника','Sulpak',  'Dyson V15 Detect',         'vacuum cleaner',               270000, 490000),
    ('Бытовая техника','Sulpak',  'Bosch Series 6 Dishwasher','dishwasher kitchen',           340000, 680000),
    ('Бытовая техника','Sulpak',  'LG WashTower',             'washing machine',              580000,1100000),
    ('Бытовая техника','Kaspi.kz','Instant Pot Duo Crisp',    'multicooker',                   95000, 210000)
  ) as t(category, source_shop, base_name, image_query, min_retail, max_retail)
),
ranked_templates as (
  select
    category,
    source_shop,
    base_name,
    image_query,
    min_retail,
    max_retail,
    row_number() over (partition by category order by base_name) as template_idx,
    count(*) over (partition by category) as template_count
  from category_templates
),
variants as (
  select array[
    'Pro','Max','Ultra','Plus','SE','Edition','2024','2025','Premium','Studio','Classic','Advanced'
  ] as arr
),
category_list as (
  select unnest(array[
    'Электроника','Красота','Одежда','Гейминг',
    'Обувь','Аксессуары','ТВ и аудио','Бытовая техника'
  ]) as category
),
sequence as (
  select cl.category, gs as seq
  from category_list cl
  cross join generate_series(1, 30) as gs
),
chosen as (
  select
    s.category,
    s.seq,
    rt.source_shop,
    rt.base_name,
    rt.image_query,
    rt.min_retail,
    rt.max_retail
  from sequence s
  join lateral (
    select *
    from ranked_templates rt
    where rt.category = s.category
      and rt.template_idx = ((s.seq - 1) % rt.template_count) + 1
    limit 1
  ) rt on true
),
raw_values as (
  select
    c.category,
    c.seq,
    c.source_shop,
    c.base_name,
    c.image_query,
    case
      when c.category = 'Красота' and c.base_name = 'Dyson Airwrap' and c.seq = 1 then 330000
      else (round((c.min_retail + random() * (c.max_retail - c.min_retail)) / 1000.0) * 1000)::int
    end as retail_price,
    case
      when c.category = 'Красота' and c.base_name = 'Dyson Airwrap' and c.seq = 1 then 33
      else (20 + floor(random() * 21))::int -- 20..40
    end as discount,
    case
      when c.category = 'Красота' and c.base_name = 'Dyson Airwrap' and c.seq = 1 then 10
      else (10 + floor(random() * 21))::int -- 10..30
    end as target_moq
  from chosen c
),
prepared as (
  select
    format(
      'pool_%s_%s',
      regexp_replace(lower(rv.category), '[^a-zа-я0-9]+', '_', 'g'),
      lpad(rv.seq::text, 2, '0')
    ) as id,
    (
      rv.base_name || ' ' ||
      (select arr[((rv.seq - 1) % array_length(arr, 1)) + 1] from variants)
    )::text as title,
    rv.category,
    rv.source_shop,
    rv.retail_price,
    case
      when rv.category = 'Красота' and rv.base_name = 'Dyson Airwrap' and rv.seq = 1 then 220000
      else greatest(
        1000,
        (round((rv.retail_price * (1 - rv.discount / 100.0)) / 1000.0) * 1000)::int
      )
    end as birge_price,
    case
      when rv.category = 'Красота' and rv.base_name = 'Dyson Airwrap' and rv.seq = 1 then 9
      else least(
        rv.target_moq - 1,
        greatest(2, (2 + floor(random() * greatest(rv.target_moq - 2, 1)))::int)
      )
    end as current_count,
    rv.target_moq,
    rv.discount,
    ('https://source.unsplash.com/1200x1200/?' ||
      replace(rv.image_query, ' ', '%20') ||
      '&sig=' || abs(hashtext(rv.category || '_' || rv.seq::text || '_' || rv.base_name))
    )::text as image_url
  from raw_values rv
)
insert into public.pools (
  id,
  title,
  category,
  source_shop,
  retail_price,
  birge_price,
  landed_cost_kzt,
  current_count,
  target_moq,
  discount,
  status,
  image_url
)
select
  p.id,
  p.title,
  p.category,
  p.source_shop,
  p.retail_price,
  p.birge_price,
  p.birge_price as landed_cost_kzt,
  p.current_count,
  p.target_moq,
  p.discount,
  case when p.current_count >= p.target_moq then 'formed' else 'collecting' end as status,
  p.image_url
from prepared p;

commit;

