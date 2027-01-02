<div align="center">
 
<img src="docs/banner.png" alt="Recorte a foto. Preencha o espaço." width="100%" />
 
# gap[]: recorte a foto. preencha o espaço.
 
![Formatos](https://img.shields.io/badge/FORMATOS-1%3A1_%C2%B7_9%3A16_%C2%B7_16%3A9-141416?style=for-the-badge&labelColor=363636)
![Saída](https://img.shields.io/badge/SA%C3%8DDA-PNG_%C2%B7_MP4-141416?style=for-the-badge&labelColor=363636)
![Engine](https://img.shields.io/badge/ENGINE-CANVAS_2D-141416?style=for-the-badge&labelColor=363636)
![PWA](https://img.shields.io/badge/PWA-INSTAL%C3%81VEL-00AEEF?style=for-the-badge&labelColor=363636)
 
[Abrir o editor](https://g-a-p.vercel.app/) · [Portfólio](https://ippod.vercel.app)
 
<p align="center">
  <i>"Colagens editoriais em que pedaços da sua imagem ocupam as lacunas do seu texto. Da galeria, da câmera ou do ano inteiro."</i>
</p>
 
</div>
 
---
 
## 🖼️ 01. FOTO & LACUNA // O PROJETO
 
O **gap[]** nasceu de uma vontade simples: fazer colagens com cara de zine e página de revista sem brigar com um editor genérico, cheio de botões, camadas e modelos prontos.
 
A ideia cabe em um gesto. Você recorta a foto, e o que saiu dela vai parar no meio da frase. O buraco fica na imagem, o pedaço preenche o texto, e os dois contam a mesma história.
 
A linguagem visual é reta: nenhum canto arredondado, papel off-white `#F2F2EC`, grafite `#141416` e ciano `#00AEEF` só nos detalhes. Cada modo tem a sua cor: vermelho no Live, verde na Galeria, azul na Retrospectiva e amarelo `#F5C400` no Rastro.
 
---
 
## ⚡ 02. RECORTE & COMPOSIÇÃO // FUNCIONALIDADES
 
A versão atual é a **2.5.0**. A capa abre quatro modos, cada um com seu delimitador e sua cor.
 
### `ga[■]p` Galeria
 
Envie uma foto ou um vídeo e monte a página no editor completo. Antes disso, uma composição geométrica desenhada por código mostra a ideia. Ela é só um exemplo e não pode ser exportada.
 
* **Texto com Lacunas:** Escreva até 100 caracteres e escolha o que marca cada espaço: parênteses, colchetes, chaves, asteriscos ou nada.
* **Recortes na Própria Foto:** Quadrado, círculo, triângulo ou estrela. A peça muda no texto conforme o recorte anda pela imagem.
* **Enquadramento Livre:** Pan e zoom de até 3×, sempre com a foto cobrindo a área inteira.
* **Tipografia Editorial:** Quatro fontes, três alinhamentos e ajuste automático para a frase nunca vazar da página.
* **Cor:** Paleta extraída da foto, amostras com acentos CMYK e RGB, campo hexadecimal e inversão em um toque.
* **Acabamento & Impressão:** Recorte limpo, linha tracejada ou adesivo com borda e sombra, mais grão ajustável, P&B, duotone e meio-tom.
* **Estilos Prontos:** *Zine*, *Capa*, *Minimal* e *CMYK* mudam o visual sem tocar na foto, no texto ou no enquadramento.
* **Formatos:** 1:1, 9:16 e 16:9, na vertical ou na horizontal, com o texto ou a imagem primeiro.
* **Vídeo:** Trechos de 1 a 15 segundos, sem som. Ao importar, o editor abre direto em **Trecho**, com a janela nos primeiros 15 segundos ou no vídeo inteiro, se ele for menor. O movimento aparece na área principal e dentro dos vãos, com os mesmos recortes, cores e efeitos.
* **Trilha de Trecho:** Uma tira de miniaturas mostra o vídeo inteiro. Arraste as alças para mudar o início e o fim, ou o meio para deslizar o trecho. A arte acompanha o quadro durante o gesto, sem os efeitos de impressão e grão, que voltam ao soltar.
* **Exportação:** PNG em alta resolução para foto e MP4 ou WebM para vídeo, gerados pelo mesmo desenho da prévia.
* **Rascunho:** Foto ou vídeo (até 100 MB) e ajustes ficam guardados no próprio aparelho e voltam ao reabrir a Galeria. **Apagar rascunho** remove tudo e volta ao início.
 
### `ga{■}p` Live
 
A câmera preenche a lacuna em tempo real, em dois passos.
 
1. **Capturar:** O formato (1:1, 9:16 ou 16:9) fica acima de uma barra de câmera: Foto e Vídeo à esquerda, obturador quadrado no centro e troca de câmera à direita, com a composição já montada. O vídeo é gravado sem som e para sozinho em 15 segundos.
2. **Editar:** A captura abre no mesmo editor da Galeria. No vídeo, a trilha de trecho também está lá. Dá para refazer sem perder o texto, o estilo nem o formato.
 
### `ga*■*p` Retrospectiva 2026
 
Até 60 fotos e vídeos em cortes secos, em uma página 9:16 de 1080 × 1920. A partir de 01/01/2027, pela data do aparelho, o modo passa a se chamar **Dump** na interface, na ficha técnica e no nome do vídeo.
 
* **Fotos e Vídeos Juntos:** O mesmo lote aceita os dois, com no máximo 8 vídeos. De cada vídeo entram até 2,5 segundos, sem som, em repetição. A cor sai de um quadro do próprio trecho.
* **Trecho de Cada Vídeo:** O detalhe do vídeo, na aba **Mídia**, tem a mesma trilha de miniaturas da Galeria. O palco mostra o quadro durante o arraste e, ao soltar, o novo trecho entra na página.
* **Prévia e Enquadramento por Item:** Abrir uma miniatura isola a foto ou o vídeo no palco. Arraste para mover, use dois dedos, a roda do mouse ou os botões para aproximar até 3× e **Centralizar** para voltar. O enquadramento vale em todos os modelos e no vídeo exportado, sem bordas vazias.
* **Vão Único:** As fotos se revezam entre dois textos, em proporção compacta, 1:1 ou 3:4. Cada vídeo fica cerca de 1 segundo em cena quando o tamanho do lote permite.
* **Múltiplos Vãos:** Grades de 6, 9 ou 12 vãos, com entrada em *Cascata* ou *Pulso*. O texto ocupa até duas linhas, sempre justificadas na largura da grade. Os vídeos rodam em todos os vãos em que aparecem.
* **Calendário:** O mês inteiro em uma página, de domingo a sábado, a partir de janeiro de 2027 e até o mês vigente. Cada arquivo vai para o dia em que foi salvo, quando a data é do mês escolhido, ou para o próximo dia livre. O limite acompanha os dias do mês, de 28 a 31 itens, e o que passar dele ao trocar para um mês menor fica guardado na lista. Toque em um dia preenchido para trocar a data, enquadrar ou mudar o trecho; escolher um dia ocupado troca os dois de lugar. O delimitador fica só no título, que sugere o mês e o ano até você escrever outro texto.
* **Cascata e Pulsando:** No Calendário, *Cascata* revela os dias em ordem e *Pulsando* alterna foto e número em corte seco. As duas terminam com o mês completo.
* **Símbolos:** Colchetes, chaves, asteriscos, parênteses, barras ou nenhum, com os vãos limpos.
* **Cores Dinâmicas:** Fundo e símbolos podem ser fixos, seguir a cor de cada foto ou alternar em ordem sorteada. A cor de cada foto pode ser trocada à mão.
* **Imagem de Fundo:** Envie uma imagem ou use uma das fotos, com véu claro, escuro ou nenhum. O texto mantém contraste mínimo de 4,5:1.
* **Grão:** A mesma textura da Galeria, de 0 a 100%, na prévia e no vídeo.
* **Ficha Técnica:** Assina a página com `gap[] · 2026` ou com o nome que você escolher. No Dump, o ano dá lugar a `Dump`.
* **Ritmo:** Vídeos de 10, 15 ou 20 segundos, com três velocidades, três ordens e quatro pausas na capa final. No vão único, todos os itens aparecem ao menos uma vez.
* **Vídeo:** Exportação local e sem som, quadro a quadro, a 30 quadros por segundo constantes em MP4 (H.264). Sem codificador direto no navegador, a gravação acontece em tempo real, em MP4 ou WebM. No Rastro, ela sai com 720 px de largura para manter o ritmo.
 
### `ga/■/p` Rastro
 
Os objetos em movimento de um vídeo viram os vãos da composição, em tela cheia. O modo abre com um clipe real de 3,8 segundos, em repetição e já rastreado: uma garça sobre o mar. Dá para testar marcações, fundos e critérios nele antes de carregar um vídeo.
 
* **Vídeo:** Envio de um arquivo, sem som, com a mesma trilha de trecho da Galeria e até 15 segundos. Funciona melhor quando o objeto está nítido e destacado.
* **Detecção:** *Movimento* acha o que se desloca, *Escuros* acha objetos escuros sobre fundo claro e *Claros* acha luzes sobre fundo escuro. O trecho é analisado no aparelho, com progresso e cancelamento, e só volta a ser analisado quando o trecho, o critério ou o alvo muda.
* **Até 5 Alvos:** Com *Alvo* ativo, toque em cada objeto. Cada toque deixa na hora uma marca numerada, de `01` a `05`, e **Rastrear** processa todos de uma vez. Os números ficam fixos e valem em Índice, Palavra, Conexões, Vazado e Aleatório.
* **Correção por Alvo:** Selecione o número para mudar o tamanho inicial (P, M ou G), remover só ele ou marcar outro ponto. Use **Instante** para ir até o segundo em que ele escapou e toque de novo: os dois pontos são ligados pelos caminhos de ida e de volta.
* **Rastreio Firme:** A busca recorta só a região do objeto na resolução original do vídeo, desconta o movimento da câmera e compara cor, luminância e contorno com o ponto que você tocou. Se um clarão ou outro objeto cobrir o alvo, a marca some e volta quando ele reaparece.
* **Câmera na Mão:** *Movimento* compensa o tremor e as mudanças de luz antes de comparar os quadros. Manchas maiores que cerca de um quinto da cena, como nuvens, ficam de fora.
* **Número Persistente:** Cada objeto mantém o mesmo número enquanto está em cena, mesmo se sumir por até dois quadros da análise ou cruzar com outro.
* **Marcações:** Barras, colchetes, mira, índice numerado, letras de uma palavra ou blocos sólidos. O tamanho segue o objeto ou usa um módulo fixo.
* **Ajuste Imediato:** Sensibilidade, quantidade de alvos, conexões entre vizinhos, cores e fundo mudam na hora, sem nova análise.
* **Fundo:** Vídeo original, preto e branco, escurecido com a cor escolhida, *Vazado*, em que a página inteira recebe a cor e o vídeo aparece só dentro dos vãos, ou *Pulso*.
* **Pulso:** Alterna em corte seco entre o Vazado e o vídeo em tela cheia. **A cada** define o ciclo, de 0,5 a 4 segundos, e **Duração do flash** vai de 0,1 a 2 segundos, sempre menor que o ciclo. **Começar em** inverte a ordem: vídeo cheio com cortes vazados. As conexões aparecem só com o vídeo aberto. As marcas mantêm a cor escolhida nos dois estados; só o texto dentro das etiquetas e a ficha ajustam o contraste.
* **Cor do Fundo:** Branco, off-white, grafite, paleta do gap[], código hexadecimal ou até cinco cores tiradas do primeiro quadro do trecho, no Vazado e no Pulso.
* **Cor:** Marcas em cor fixa, na cor predominante do vídeo ou com uma cor para cada objeto.
* **Formatos:** 9:16, 4:5, 1:1 e 16:9 (1920 × 1080). No 9:16, o botão **Guia Story** mostra a área segura só na prévia.
* **Ficha Técnica:** `gap[] · 2027`, ou o nome que você escolher.
* **Exportação:** MP4 (H.264) sem som, gerado quadro a quadro a 30 quadros por segundo constantes. O vídeo sai completo mesmo quando o aparelho demora mais para desenhar.
 
### Feito para o celular
 
Instala na tela inicial e abre como um app, sem a barra do navegador. As ferramentas ficam em uma barra inferior, com alvos de toque de pelo menos 44 px e respeito à área segura do iOS.
 
---
 
## 🎛️ 03. CONTROLES & NAVEGAÇÃO
 
| Ação | Como fazer | O que acontece |
| :--- | :---: | :--- |
| **Mover um recorte** | Arrastar o recorte na foto | A peça correspondente muda no texto |
| **Mover a foto** | Arrastar a foto | O enquadramento acompanha, sem bordas vazias |
| **Aproximar** | Dois dedos | Zoom de até 3× |
| **Resetar o enquadramento** | Toque duplo | Volta ao enquadramento original |
| **Randomizar** | Botão na barra inferior | Embaralha a posição dos recortes até surgir uma composição que você não teria planejado |
| **Salvar a arte no iPhone** | Pressionar e segurar a arte exportada | A arte abre em tela cheia e vai para o app Fotos |
| **Escolher o trecho do vídeo** | Arrastar as alças ou o meio da trilha | O trecho muda entre 1 e 15 segundos, ou entre 0,5 e 2,5 na Retrospectiva. No Rastro, soltar a trilha analisa o novo trecho; no teclado, as setas ajustam em passos de 0,1 s |
| **Rastrear objetos** | Tocar em até 5 com *Alvo* ativo e depois em Rastrear, no Rastro | O vídeo pausa, cada toque ganha um número e o trecho inteiro é rastreado de uma vez |
| **Trocar o dia no Calendário** | Tocar no dia no palco, ou na miniatura em Mídia, e escolher de 01 a 31 | O item muda de dia; se o dia estiver ocupado, os dois trocam de lugar |
| **Escolher a capa final** | Abrir a miniatura em Mídia e tocar em Capa | Ela fecha cada ciclo e recebe a pausa |
| **Salvar o vídeo** | Exportar e depois Salvar ou Baixar | No celular abre o menu de compartilhamento; no computador, baixa o arquivo |
 
---
 
## 🛡️ 04. PRIVACIDADE & CUIDADO TÉCNICO
 
1. **A foto não sai do aparelho:** Câmera, leitura, recorte, efeitos e gravação do vídeo acontecem no navegador. Não há servidor recebendo imagens, nem conta para criar.
2. **Fontes junto com o app:** As quatro famílias são servidas pelo próprio site, sem chamadas a serviços externos.
3. **Memória sob controle:** Fotos grandes são reduzidas antes do uso e a exportação respeita limites seguros de canvas para o iOS. Na Retrospectiva, cada vídeo vira uma sequência curta de quadros leves e o arquivo é fechado logo depois da leitura.
4. **Rascunho sob seu controle:** Só a Galeria guarda trabalho, em IndexedDB, neste navegador e neste aparelho. Se faltar espaço, o app avisa e continua funcionando.
5. **Limpeza automática:** A câmera desliga ao terminar a gravação e ao sair do Live, o vídeo e o mapa do Rastro e as fotos e os quadros de vídeo da Retrospectiva são descartados ao voltar para a capa e os endereços temporários são liberados depois do uso.
6. **Erros sem surpresa:** Se a imagem não puder ser aberta ou o navegador não gravar vídeo, o app avisa e mantém o que já estava na tela.
7. **Edição protegida:** Enquanto fotos, fundo, vídeo ou rastreamento são processados, os controles ficam travados e só o cancelamento continua disponível.
8. **Saída confirmada:** Com trabalho em andamento na Galeria, na Retrospectiva ou no Rastro, voltar pede confirmação, e o foco começa em *Continuar*.
 
### Decisões técnicas
 
* **Por que Canvas 2D:** A página é feita de texto medido, recortes, máscaras e efeitos sobre pixels. O Canvas 2D resolve tudo isso em uma superfície só, sem biblioteca de renderização, e entrega o resultado direto como PNG ou como quadros de vídeo.
* **Por que um único desenho:** A prévia e a exportação chamam a mesma função (`drawComposition` na Galeria e no Live, `drawRetrospective` na Retrospectiva, `drawTrace` no Rastro). Muda só a escala ou o instante. Não há uma segunda versão do layout para manter igual à primeira.
* **Por que tudo é local:** Leitura, recorte, efeitos e gravação já cabem no navegador. Sem servidor para receber fotos, elas não precisam sair do aparelho.
* **Por que os modos são isolados:** Live, Galeria, Retrospectiva e Rastro não compartilham fotos, vídeos nem ajustes. O que muda em um não aparece nos outros.
 
---
 
## 🛠️ 05. ESPECIFICAÇÕES TÉCNICAS // TECH STACK
 
* **Core:** React 19 + TypeScript 6 + Vite 8
* **Imagem:** Canvas 2D na prévia, no PNG e em cada quadro do vídeo
* **Câmera & Vídeo:** MediaDevices, WebCodecs com empacotador MP4 próprio e, como alternativa, `captureStream` e MediaRecorder
* **Estado:** Zustand 5
* **Motion:** GSAP 3 na transição entre formatos
* **Estilização:** styled-components 6 + React Icons (Phosphor) + Fontsource para as fontes locais
* **Rascunho:** IndexedDB, nativo do navegador
* **Qualidade:** ESLint 10 + typescript-eslint 8 + Vitest 5, com 368 testes de geometria, ajuste de texto, duração e ordem do vídeo, trilha de trecho, gravação no Live, arquivo MP4 e ritmo dos quadros, fila de busca da trilha, botão único de exportar, vídeos na Retrospectiva com trecho e enquadramento por item, dias, datas e animações do Calendário, detecção, até 5 alvos com tremor e clarão, câmera na mão, cortes do Pulso e desenho do Rastro, virada de data, exemplo e rascunho
* **CI:** GitHub Actions com lint, testes e build
* **Instalação & Deploy:** Web App Manifest + Vercel
 
---
 
## 🔒 06. LICENÇA & DIREITOS AUTORAIS
 
Este código e o projeto estão disponíveis apenas para visualização e avaliação de portfólio. **Todos os direitos são reservados a Pedro Paulo (2026).**
 
Sem autorização prévia e por escrito, **não é permitido**:
 
* Copiar, clonar, espelhar ou redistribuir o código, o layout, a direção de arte ou os assets;
* Modificar ou criar versões derivadas e templates a partir do projeto;
* Publicar ou hospedar o projeto, no todo ou em parte, para uso pessoal ou comercial.
 
**Pull Requests, issues e contribuições externas não são aceitos.**
 
---
 
<div align="center">
 
**Designed & Engineered by Pedro Paulo (Pepe) in Sergipe, Brazil**  
`Feito para quem enxerga espaço onde os outros veem vazio.`
 
[![GitHub](https://img.shields.io/badge/GITHUB-pepepepu-141416?style=flat-square&logo=github&logoColor=FAFAF7&labelColor=363636)](https://github.com/pepepepu)
[![LinkedIn](https://img.shields.io/badge/LINKEDIN-pp--oliveira-141416?style=flat-square&labelColor=363636)](https://www.linkedin.com/in/pp-oliveira/)
[![E-mail](https://img.shields.io/badge/EMAIL-pedropaulo127oliveira%40gmail.com-141416?style=flat-square&logo=gmail&logoColor=FAFAF7&labelColor=363636)](mailto:pedropaulo127oliveira@gmail.com)
 
</div>
 
