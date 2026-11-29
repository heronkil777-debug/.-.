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

## O que falta o cliente mandar

Está tudo marcado no código para não publicar por engano:

1. **WhatsApp** — `contato.html` e o botão flutuante usam `5500000000000`.
   Trocar pelo número real (formato: `55` + DDD + número).
2. **Endereço e horários** — usei "Rua das Acácias, 412" e horários plausíveis
   como exemplo; estão em todas as páginas.
3. **Preços do cardápio** — os valores são uma sugestão coerente com o que o
   cliente descreveu ("não é pizza de R$ 80"), mas quem decide é ele.
4. **Mapa** — hoje é um marcador com link para o OpenStreetMap, sem chave de
   API. O ideal é o embed do Google Meu Negócio da Fornalha (se ela já tiver
   perfil no Google) ou o iframe do OpenStreetMap com as coordenadas reais.
5. **E-mail** — `contato@fornalha.com.br` é provisório.
6. **Fotos reais** — ver seção acima.

## Verificado

Todas as cinco páginas foram abertas em navegador de verdade (Chromium) em
1440×900 e 390×844: sem erro de console, navegação funcionando, abas do
cardápio filtrando e gravando a categoria na URL, fontes carregando de
`assets/fonts` (não do Google), imagens respondendo 200.

Pontos corrigidos durante essa verificação: "Início" duplicado no menu, nome da
casa saindo em sans em vez de manuscrita, e o menu do celular sendo empurrado
para fora da tela.
