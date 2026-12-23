<p align="center">
  <img src="docs/banner.png" alt="Recorte a foto. Preencha o espaço." width="100%" />
</p>

<h1 align="center">gap[]</h1>

<p align="center">
  <strong>Recorte a foto. Preencha o espaço.</strong><br />
  <sub>Um editor de colagens editoriais em que pedaços da sua imagem ocupam as lacunas do seu texto.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-141416?style=flat-square&logo=react&logoColor=FAFAF7&labelColor=363636" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-141416?style=flat-square&logo=typescript&logoColor=FAFAF7&labelColor=363636" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite-8-141416?style=flat-square&logo=vite&logoColor=FAFAF7&labelColor=363636" alt="Vite 8" />
  <img src="https://img.shields.io/badge/styled--components-6-141416?style=flat-square&logo=styledcomponents&logoColor=FAFAF7&labelColor=363636" alt="styled-components 6" />
  <img src="https://img.shields.io/badge/Zustand-5-141416?style=flat-square&labelColor=363636" alt="Zustand 5" />
  <img src="https://img.shields.io/badge/GSAP-3-141416?style=flat-square&labelColor=363636" alt="GSAP 3" />
  <img src="https://img.shields.io/badge/Canvas-2D-141416?style=flat-square&labelColor=363636" alt="Canvas 2D" />
  <img src="https://img.shields.io/badge/PWA-instal%C3%A1vel-00AEEF?style=flat-square&labelColor=363636" alt="PWA instalável" />
</p>

---

## A história

O gap[] nasceu de uma vontade simples: fazer colagens com cara de zine e página de revista sem brigar com um editor genérico, cheio de botões, camadas e modelos prontos. A ideia cabe em um gesto. Você recorta a foto, e o que saiu dela vai parar no meio da frase. O buraco fica na imagem, o pedaço preenche o texto, e os dois contam a mesma história.

## O que ele faz

| | |
| --- | --- |
| **Texto com lacunas** | Escreva até 100 caracteres e escolha o que marca cada espaço: parênteses, colchetes, chaves, asteriscos ou nada. |
| **Recortes na própria foto** | Quadrado, círculo, triângulo ou estrela. Arraste cada recorte direto na imagem e veja a peça mudar no texto. |
| **Enquadramento livre** | Pan e zoom de até 3×, sempre com a foto cobrindo a área inteira. |
| **Tipografia editorial** | Quatro fontes, três alinhamentos e ajuste automático para a frase nunca vazar da página. |
| **Cor** | Paleta extraída da foto, amostras com acentos CMYK e RGB, campo hexadecimal e inversão em um toque. |
| **Acabamento** | Recorte limpo, linha tracejada de corte ou adesivo com borda e sombra. |
| **Impressão** | Grão ajustável, P&B, duotone e meio-tom. |
| **Estilos prontos** | Zine, Capa, Minimal e CMYK mudam o visual sem tocar na foto, no texto ou no enquadramento. |
| **Formatos** | 1:1, 9:16 e 16:9, na vertical ou na horizontal, com o texto ou a imagem primeiro. |
| **Randomizar** | Embaralha a posição dos recortes até aparecer uma composição que você não teria planejado. |
| **Exportação** | PNG em alta resolução, gerado pelo mesmo desenho da prévia. |

## Feito para o celular

O gap[] pode ser instalado na tela inicial e abre como um app, sem a barra do navegador. As ferramentas ficam em uma barra inferior que desliza para o lado, com o botão de randomizar sempre à mão e respeito à área segura do iOS.

Os alvos de toque têm pelo menos 44 px. Um dedo arrasta o recorte ou a foto, dois dedos aproximam, e um toque duplo devolve o enquadramento original. No iPhone, a arte exportada abre em tela cheia para você pressionar, segurar e salvar em Fotos.

A linguagem visual é reta: nenhum canto arredondado, papel off-white `#F2F2EC`, grafite `#141416` e ciano `#00AEEF` só nos detalhes.

## Privacidade e cuidado técnico

- **A foto não sai do aparelho.** Leitura, recorte, efeitos e exportação acontecem no navegador. Não há servidor recebendo imagens, nem conta para criar.
- **Fontes junto com o app.** As quatro famílias são servidas pelo próprio site, sem chamadas a serviços externos.
- **Memória sob controle.** Fotos grandes são reduzidas antes do uso e a exportação respeita limites seguros de canvas para o iOS.
- **Limpeza.** Os endereços temporários são liberados depois da leitura da foto, do download e do fechamento da prévia exportada.
- **Arquivos inválidos não quebram a composição.** Se a imagem não puder ser aberta, o app avisa e mantém o que já estava na tela.

## Por baixo do capô

| Interface & Render | Ferramentas & Deploy |
| --- | --- |
| React 19 + TypeScript 6 | Vite 8 |
| styled-components 6 | ESLint 10 + typescript-eslint 8 |
| Zustand 5 para o estado | Fontsource para as fontes locais |
| Canvas 2D na prévia e no PNG | Web App Manifest |
| GSAP 3 na transição entre formatos | Vercel, em [g-a-p.vercel.app](https://g-a-p.vercel.app/) |
| React Icons (Phosphor) | |

<p align="center">
  <sub>Feito por Pedro Paulo, para quem enxerga espaço onde os outros veem vazio.</sub>
</p>
