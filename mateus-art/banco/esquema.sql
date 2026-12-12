-- ===================================================================
-- Site de comissões do Mateus — banco no Supabase
--
-- Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
-- Depois crie o balde de imagens (instruções no LEIA-ME-BANCO.txt).
-- ===================================================================

-- ---------- perfil (uma linha só: id = 1) ----------
create table if not exists site_perfil (
  id           integer primary key default 1,
  nome         text not null default '',
  titulo       text not null default '',
  bio          text not null default '',
  estilo       text not null default '',
  discord      text not null default '',
  discord_nome text not null default '',
  tiktok       text not null default '',
  tiktok_nome  text not null default '',
  email        text not null default '',
  foto         text not null default '',   -- "artes/x.jpg" (balde) ou link
  logo         text not null default '',
  tema         text not null default 'claro',  -- 'claro' ou 'escuro'
  fonte        text not null default 'classica',   -- classica|elegante|moderna|impacto|geometrica
  paleta       text not null default 'ferrugem',   -- ferrugem|vinho|floresta|oceano|grafite
  constraint site_perfil_uma_linha check (id = 1)
);

-- ---------- categorias ----------
create table if not exists site_categoria (
  id        text primary key,
  nome      text not null default '',
  descricao text not null default '',
  ordem     integer not null default 0
);

-- ---------- serviços e preços ----------
create table if not exists site_servico (
  id        text primary key,
  categoria text not null default '',
  nome      text not null default '',
  preco     numeric(10, 2) not null default 0,
  descricao text not null default '',
  imagem    text not null default '',
  ordem     integer not null default 0
);

-- ---------- pacotes ----------
create table if not exists site_pacote (
  id       text primary key,
  nome     text not null default '',
  preco    numeric(10, 2) not null default 0,
  resumo   text not null default '',
  itens    jsonb not null default '[]'::jsonb,   -- o que o cliente lê
  inclui   jsonb not null default '[]'::jsonb,   -- nomes de serviços já pagos
  imagem   text not null default '',
  destaque boolean not null default false,
  ordem    integer not null default 0
);

-- ---------- portfólio ----------
create table if not exists site_galeria (
  id        text primary key,
  imagem    text not null default '',
  titulo    text not null default '',
  descricao text not null default '',
  categoria text not null default '',
  ordem     integer not null default 0
);

-- ---------- pagamento (uma linha só: id = 1) ----------
create table if not exists site_pagamento (
  id         integer primary key default 1,
  titular    text not null default '',
  chave      text not null default '',
  tipo_chave text not null default 'aleatória',
  qr         text not null default '',
  instrucoes text not null default '',
  condicoes  jsonb not null default '[]'::jsonb,
  constraint site_pagamento_uma_linha check (id = 1)
);

-- ---------- pedidos que o site registra (opcional, é histórico) ----------
create table if not exists site_pedido (
  id         uuid primary key default gen_random_uuid(),
  criado_em  timestamptz not null default now(),
  pacote     text,
  escolhidos jsonb not null default '[]'::jsonb,
  total      numeric(10, 2) not null default 0,
  mensagem   text not null default ''
);

-- ===================================================================
-- Segurança
--
-- O site fala com o banco SÓ pelo servidor, usando a chave secreta
-- (service role), que ignora RLS. O navegador do visitante nunca vê
-- essa chave. Mesmo assim deixamos RLS ligado em tudo: se alguém tentar
-- ler direto com a chave pública do projeto, não vê nada.
-- ===================================================================
alter table site_perfil    enable row level security;
alter table site_categoria enable row level security;
alter table site_servico   enable row level security;
alter table site_pacote    enable row level security;
alter table site_galeria   enable row level security;
alter table site_pagamento enable row level security;
alter table site_pedido    enable row level security;

-- Nenhuma política = ninguém entra com a chave pública.
-- (O servidor do site usa a chave secreta e continua funcionando.)

-- ===================================================================
-- Conteúdo inicial (o que o Mateus mandou) — rode uma vez.
-- Se rodar de novo, não duplica: usa "on conflict do nothing".
-- ===================================================================

insert into site_perfil (id, nome, titulo, bio, estilo, discord, discord_nome, tiktok, tiktok_nome)
values (
  1,
  'Mateus',
  'Ilustrador de mangá e anime',
  'Ilustrador digital há alguns anos, apaixonado por mangá e anime. Faço desde ícone de perfil até ilustração com cenário, sempre conversando com o cliente para chegar no resultado que ele imaginou.',
  'Estilo mangá/anime com traço limpo, sombras em camadas e cores saturadas na medida.',
  'https://discord.com/users/mateusart44',
  '@mateusart44',
  'https://www.tiktok.com/@mateusart44',
  '@mateusart44'
) on conflict (id) do nothing;

insert into site_categoria (id, nome, descricao, ordem) values
  ('ilustracoes', 'Ilustrações', 'Do ícone ao cenário completo.', 0),
  ('estilos', 'Estilos de arte', 'Quanto de acabamento a arte leva.', 1),
  ('design', 'Design de personagens', 'Criar do zero, roupa, expressões, folha.', 2),
  ('adicionais', 'Adicionais', 'Somam ao valor base do pedido.', 3)
on conflict (id) do nothing;

insert into site_servico (id, categoria, nome, preco, descricao, ordem) values
  ('i1', 'ilustracoes', 'Ícone / rosto',           25,  'Retrato curto, pensado para foto de perfil.', 0),
  ('i2', 'ilustracoes', 'Busto',                   40,  'Do peito para cima, com expressão trabalhada.', 1),
  ('i3', 'ilustracoes', 'Meio corpo',              60,  'Da cintura para cima, pose simples.', 2),
  ('i4', 'ilustracoes', 'Corpo inteiro',           90,  'Personagem completo, pose à escolha.', 3),
  ('i5', 'ilustracoes', 'Ilustração detalhada',    130, 'Corpo inteiro com pose elaborada e acabamento.', 4),
  ('i6', 'ilustracoes', 'Ilustração com cenário',  180, 'Personagem inserido em ambiente trabalhado.', 5),

  ('e1', 'estilos', 'Esboço',            20,  'Traço solto, para aprovar a ideia antes de finalizar.', 6),
  ('e2', 'estilos', 'Lineart',           35,  'Arte finalizada em traço, sem cor.', 7),
  ('e3', 'estilos', 'Preto e branco',    50,  'Traço com sombras em cinza, estilo página de mangá.', 8),
  ('e4', 'estilos', 'Colorido simples',  70,  'Cores chapadas, sombra leve.', 9),
  ('e5', 'estilos', 'Colorido completo', 100, 'Cores com sombra, luz e acabamento.', 10),
  ('e6', 'estilos', 'Pintura detalhada', 140, 'Pintura com textura, iluminação e detalhe fino.', 11),

  ('d1', 'design', 'Design básico',                  60,  'Personagem original com roupa simples.', 12),
  ('d2', 'design', 'Design completo',                100, 'Personagem original com roupa e detalhes.', 13),
  ('d3', 'design', 'Design de roupa',                45,  'Traje completo em cima de um personagem que já existe.', 14),
  ('d4', 'design', 'Expressões faciais',             35,  'Conjunto de expressões do mesmo rosto.', 15),
  ('d5', 'design', 'Folha de personagem',            120, 'Frente, costas, detalhes e variações no mesmo quadro.', 16),
  ('d6', 'design', 'Design de personagem original',  150, 'Criação do zero: rosto, corpo, roupa e identidade.', 17),

  ('a1', 'adicionais', 'Personagem extra',                    35, 'Mais um personagem na mesma arte.', 18),
  ('a2', 'adicionais', 'Cenário simples',                     25, 'Fundo com forma e cor, sem muitos detalhes.', 19),
  ('a3', 'adicionais', 'Cenário detalhado',                   60, 'Ambiente trabalhado, com profundidade.', 20),
  ('a4', 'adicionais', 'Detalhes complexos',                  20, 'Armadura, tecido trabalhado, efeitos.', 21),
  ('a5', 'adicionais', 'Acessórios extras',                   15, 'Armas, joias, itens de cena.', 22),
  ('a6', 'adicionais', 'Alterações extras após aprovação',    15, 'Mudanças pedidas depois do esboço aprovado.', 23)
on conflict (id) do nothing;

insert into site_pacote (id, nome, preco, resumo, itens, inclui, destaque, ordem) values
  ('basico', 'Pacote básico', 60, 'Para quem quer uma arte limpa e rápida.',
   '["1 personagem","Meio corpo","Lineart","Coloração simples"]'::jsonb,
   '["Meio corpo","Lineart","Colorido simples"]'::jsonb, false, 0),

  ('premium', 'Pacote premium', 120, 'O mais pedido: corpo inteiro com acabamento.',
   '["1 personagem","Corpo inteiro","Arte colorida","Sombras e detalhes","Acabamento completo"]'::jsonb,
   '["Corpo inteiro","Colorido completo"]'::jsonb, true, 1),

  ('completo', 'Pacote completo', 200, 'Folha de personagem pronta para jogar ou publicar.',
   '["1 personagem original","Corpo inteiro","Design de roupa","3 expressões faciais","Paleta de cores","Cenário simples","Arte totalmente colorida","Acabamento detalhado"]'::jsonb,
   '["Design de personagem original","Design de roupa","Expressões faciais","Cenário simples","Pintura detalhada"]'::jsonb, false, 2)
on conflict (id) do nothing;

insert into site_pagamento (id, titular, chave, tipo_chave, instrucoes, condicoes)
values (
  1,
  'Mateus (ilustrador)',
  'troque-esta-chave-no-painel',
  'aleatória',
  'Pague 50% para eu começar o esboço. Os outros 50% ficam para a entrega da arte final. Mande o comprovante pelo Discord junto com as referências.',
  '["50% no início e 50% na entrega.","Me explique a ideia e mande referências antes de começarmos.","O prazo é combinado antes de eu começar.","Não aceito mudanças que troquem completamente a proposta depois que o esboço já foi aprovado.","Os valores podem subir conforme a complexidade do pedido.","Esses preços são uma sugestão inicial, não uma avaliação fechada do meu trabalho — posso ajustar."]'::jsonb
) on conflict (id) do nothing;
