# VÉRAN — Private Retreat

Site conceitual de um resort privativo fictício nos Alpes. Projeto de portfólio.

**Site no ar:** https://veran-private-retreat.vercel.app

## A ideia

Traduzir em interface a sensação de luxo silencioso: muito espaço, pouco texto, fotografia respirando e movimento que conduz em vez de chamar atenção.

## Decisões de design

- **Entrada imersiva:** o nome VÉRAN aparece vazado sobre a paisagem e a câmera mergulha no R, a letra do meio, até a foto tomar a tela. É a primeira impressão de "chegar" ao lugar.
- **Conceito "cota":** as curvas de nível do terreno viram as curvas entre as seções, como se a página descesse a montanha.
- **Suítes com seletor na própria janela:** a fotografia é o controle.
- **Um dia no VÉRAN:** a cor de fundo acompanha a luz de cada momento do dia.
- **Reservas:** calendário de período próprio, acessível por teclado, com fallback nativo.

## Técnica

- HTML, CSS e JavaScript puros, sem framework nem dependências.
- Animações no compositor (transform/opacity) para manter a fluidez no celular.
- Imagens responsivas em AVIF e WebP, em três larguras.
- Respeita `prefers-reduced-motion`.

## Créditos

Direção de arte, conceito, código e motion: Gabriel Medeiros.
Imagens geradas com IA sob direção de arte própria.
Fontes Archivo e Newsreader (Google Fonts), sob SIL Open Font License 1.1 — não cobertas pela licença deste repositório.

## Licença

Todos os direitos reservados. Veja [LICENSE](LICENSE).
