-- ============================================================
-- MESA — dados de demonstração
-- Aplicar DEPOIS de 0001_schema.sql.
-- Produtores e lotes são fictícios; regiões, variedades e processos são reais.
-- As notas são inventadas com critério (88+ só para lotes de fermentação/geisha).
-- ============================================================

insert into public.produtores (nome, regiao, estado, altitude_m) values
  ('Sítio Serra Alta',      'Serra da Mantiqueira', 'MG', 1180),
  ('Fazenda Meia-Lua',      'Cerrado Mineiro',      'MG',  980),
  ('Sítio Canaã',           'Caparaó',              'ES', 1250),
  ('Fazenda Vale Verde',    'Alta Mogiana',         'SP',  890),
  ('Sítio Boa Esperança',   'Chapada Diamantina',   'BA', 1100),
  ('Fazenda Três Rios',     'Sul de Minas',         'MG',  760)
on conflict (nome) do nothing;

insert into public.lotes (produtor_id, nome, variedade, processo, torra, data_torra, safra, notas)
select p.id, v.nome, v.variedade, v.processo, v.torra, v.data_torra::date, v.safra, v.notas
from (values
  ('Sítio Serra Alta',    'Reserva do Vale',  'Catuaí 144',      'fermentacao anaerobica', 'media clara', '2026-10-02', '2026', 'chocolate ao leite, tangerina, mel'),
  ('Sítio Serra Alta',    'Lote da Nascente', 'Bourbon Amarelo', 'cereja descascado',      'media',       '2026-09-18', '2026', 'caramelo, amendoim torrado, laranja'),
  ('Fazenda Meia-Lua',    'Cerrado Clássico', 'Mundo Novo',      'natural',                'media',       '2026-09-25', '2026', 'castanha, cacau, açúcar mascavo'),
  ('Fazenda Meia-Lua',    'Meia-Lua Honey',   'Acaiá',           'honey',                  'media clara', '2026-10-05', '2026', 'mel, damasco, nozes'),
  ('Sítio Canaã',         'Caparaó Geisha',   'Geisha',          'fermentacao anaerobica', 'clara',       '2026-10-11', '2026', 'jasmim, pêssego, bergamota'),
  ('Fazenda Vale Verde',  'Mogiana Tradição', 'Catuaí Amarelo',  'semi-lavado',            'media',       '2026-09-12', '2026', 'pão de mel, cacau, nozes'),
  ('Sítio Boa Esperança', 'Chapada Flor',     'Pacamara',        'fermentacao induzida',   'clara',       '2026-10-14', '2026', 'flor de laranjeira, manga, mel'),
  ('Fazenda Três Rios',   'Três Rios Diário', 'Topázio',         'natural',                'media escura', '2026-09-30', '2026', 'chocolate amargo, avelã, tabaco')
) as v(produtor, nome, variedade, processo, torra, data_torra, safra, notas)
join public.produtores p on p.nome = v.produtor
on conflict (produtor_id, nome) do nothing;

insert into public.provas
  (lote_id, data, provador, metodo, dose_g, agua_ml, temp_c, tempo_s, moagem,
   nota_aroma, nota_acidez, nota_corpo, nota_docura, nota_final, comentario)
select l.id, v.data::date, v.provador, v.metodo, v.dose_g, v.agua_ml, v.temp_c, v.tempo_s, v.moagem,
       v.aroma, v.acidez, v.corpo, v.docura, v.final, v.comentario
from (values
  ('Reserva do Vale',  '2026-10-20', 'casa',   'v60',            15.0, 240.0, 93.0, 165, 'media fina',   9.0, 8.6, 8.2, 9.2, 8.8, 'Doçura abre antes da acidez; final longo.'),
  ('Reserva do Vale',  '2026-10-24', 'casa',   'espresso',       18.0,  40.0, 92.0,  28, 'fina',         8.6, 8.9, 9.0, 8.4, 8.2, 'Bomba em 28s; acidez de tangerina domina.'),
  ('Lote da Nascente', '2026-10-18', 'casa',   'aeropress',      16.0, 220.0, 88.0, 120, 'media fina',   8.2, 7.6, 8.0, 8.4, 7.8, 'Caramelo claro, corpo cremoso.'),
  ('Cerrado Clássico', '2026-10-15', 'casa',   'prensa francesa',20.0, 300.0, 94.0, 240, 'grossa',       7.8, 6.9, 8.6, 8.0, 7.6, 'Seguro e redondo; pouca acidez.'),
  ('Meia-Lua Honey',   '2026-10-22', 'casa',   'v60',            15.0, 250.0, 92.0, 180, 'media',        8.4, 8.0, 7.8, 8.6, 8.2, 'Mel evidente, damasco ao esfriar.'),
  ('Caparaó Geisha',   '2026-10-25', 'casa',   'v60',            14.0, 250.0, 94.0, 195, 'media fina',   9.4, 9.0, 7.4, 9.2, 9.0, 'Jasmim no aroma; pêssego do início ao fim.'),
  ('Caparaó Geisha',   '2026-10-26', 'visita', 'sifao',          18.0, 260.0, 91.0, 150, 'media',        9.2, 8.8, 7.8, 9.0, 8.8, 'Corpo maior que no V60, sem perder o floral.'),
  ('Mogiana Tradição', '2026-10-12', 'casa',   'moka',           14.0, 150.0, 95.0, 120, 'fina',         7.4, 7.0, 8.2, 7.6, 7.2, 'Moka puxa amargor; reduzir tempo.'),
  ('Chapada Flor',     '2026-10-27', 'casa',   'v60',            15.0, 255.0, 93.0, 190, 'media fina',   8.8, 8.4, 7.6, 9.0, 8.6, 'Flor de laranjeira e manga madura.'),
  ('Três Rios Diário', '2026-10-10', 'casa',   'espresso',       18.0,  45.0, 92.0,  26, 'fina',         7.2, 6.6, 8.8, 7.4, 7.0, 'Chocolate amargo com tabaco no final.'),
  ('Três Rios Diário', '2026-10-13', 'casa',   'cold brew',      60.0, 600.0, 22.0, 50400, 'grossa',     7.6, 6.4, 8.4, 7.8, 7.6, '18h na geladeira; doçura aparece bem.')
) as v(lote, data, provador, metodo, dose_g, agua_ml, temp_c, tempo_s, moagem, aroma, acidez, corpo, docura, final, comentario)
join public.lotes l on l.nome = v.lote
on conflict (lote_id, data, metodo, provador) do nothing;
