# Fornalha — site da pizzaria

Site estático (HTML, CSS e um arquivo pequeno de JavaScript). Não precisa de
build, banco, palavra-passe nem mensalidade de plataforma: é só subir a pasta.

## Ver no seu computador

Na pasta do projeto:

```
python3 -m http.server 8080
```

E abrir `http://localhost:8080`.

## Publicar

Arraste a pasta inteira para Netlify Drop, Vercel ou Cloudflare Pages — ou
copie via FTP para a hospedagem que o Marcão já tiver. Não há chave de API
envolvida.

## Páginas

| arquivo | conteúdo |
| --- | --- |
| `index.html` | capa com o forno, frase de efeito, como a pizza é feita, três destaques |
| `cardapio.html` | tradicionais, especiais da casa, doces e bebidas, com preço e ingredientes |
| `sobre.html` | a história dos 8 anos, o Marcão, a equipe, os princípios |
| `localizacao.html` | mapa, endereço, horário, retirada, delivery, estacionamento |
| `contato.html` | WhatsApp em destaque, telefone, e-mail, como pedir em 3 passos |

## Decisões que seguem o pedido do cliente

- **Paleta**: carvão `#1a1613`, brasa `#d9481f`, farinha `#f2e8d5`. Nenhum
  verde/vermelho/branco de bandeira.
- **Fonte manuscrita só onde é "feito à mão"**: nome da casa, nome dos pratos e
  a citação do Marcão. Todo o resto em Inter, pensado primeiro para o celular.
- **Sem formulário**: contato é WhatsApp, com botão fixo no canto em todas as
  páginas.
- **Sem pop-up, sem newsletter, sem rastreador.**
- **Cardápio com abas** que também funcionam sem JavaScript (todos os grupos
  aparecem) e com link direto por categoria (`cardapio.html?categoria=doces`) —
  bom para mandar no zap.

## Imagens

As cinco fotos em `public/images/` foram geradas por IA como referência de
clima (forno, massa, fatia, salão, equipe). **Não são da pizzaria do Marcão.**
Antes de publicar, troque pelas fotos reais — basta manter os mesmos nomes de
arquivo. Fotos reais do forno dele vão vender muito mais do que qualquer imagem
gerada.

## Dados preenchidos — e o que conferir com o Marcão

O site está completo e publicável, mas os dados de contato são **fictícios**,
escolhidos para ficar coerente com o bairro que o cliente descreveu. Trocar
pelos reais antes de ir ao ar:

| onde | valor no site | trocar por |
| --- | --- | --- |
| WhatsApp (5 páginas + botão flutuante) | `(18) 98877-1234` → `wa.me/5518988771234` | número real |
| Endereço | Rua Coronel Albino, 312 — Vila Formosa, Presidente Prudente/SP | endereço real |
| Horário | ter–qui 18h–23h · sex/sáb 18h–23h30 · dom 18h–22h30 · seg fechado | horário real |
| Preços | tradicionais R$ 34–52 · especiais R$ 50–59 · doces R$ 33–34 · bebidas R$ 6–16 | tabela do Marcão |
| Delivery | só no bairro, taxa R$ 6, 40–50 min | confirmar se existe e a taxa |
| E-mail | contato@fornalha.com.br | e-mail real ou remover |
| Mapa | bloco estilizado com botão para Google Maps/OSM | embed do Google Meu Negócio, se tiver |
| Fotos | 5 imagens geradas por IA | fotos reais da pizzaria |

Para trocar o número de uma vez, é só substituir `5518988771234` e
`(18) 98877-1234` em todos os arquivos:

```
grep -rl 5518988771234 . | xargs sed -i 's/5518988771234/55SEUNUMERO/g'
```

## Verificado

Todas as cinco páginas foram abertas em navegador de verdade (Chromium) em
1440×900 e 390×844: sem erro de console, navegação funcionando, abas do
cardápio filtrando e gravando a categoria na URL, fontes carregando de
`assets/fonts` (não do Google), imagens respondendo 200.

Pontos corrigidos durante essa verificação: "Início" duplicado no menu, nome da
casa saindo em sans em vez de manuscrita, e o menu do celular sendo empurrado
para fora da tela.
