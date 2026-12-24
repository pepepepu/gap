<div align="center">
 
<img src="docs/banner.png" alt="Recorte a foto. Preencha o espaço." width="100%" />
 
# gap[] — Editor de Colagens Editoriais
### **Recorte a foto. Preencha o espaço.**
 
![Formatos](https://img.shields.io/badge/FORMATOS-1%3A1_%C2%B7_9%3A16_%C2%B7_16%3A9-141416?style=for-the-badge&labelColor=363636)
![Saída](https://img.shields.io/badge/SA%C3%8DDA-PNG-141416?style=for-the-badge&labelColor=363636)
![Engine](https://img.shields.io/badge/ENGINE-CANVAS_2D-141416?style=for-the-badge&labelColor=363636)
![PWA](https://img.shields.io/badge/PWA-INSTAL%C3%81VEL-00AEEF?style=for-the-badge&labelColor=363636)
 
[Abrir o editor](https://g-a-p.vercel.app/) · [Portfólio](https://ippod.vercel.app)
 
<p align="center">
  <i>"Um editor de colagens editoriais em que pedaços da sua imagem ocupam as lacunas do seu texto."</i>
</p>
 
</div>
 
---
 
## 🖼️ 01. FOTO & LACUNA // O PROJETO
 
O **gap[]** nasceu de uma vontade simples: fazer colagens com cara de zine e página de revista sem brigar com um editor genérico, cheio de botões, camadas e modelos prontos.
 
A ideia cabe em um gesto. Você recorta a foto, e o que saiu dela vai parar no meio da frase. O buraco fica na imagem, o pedaço preenche o texto, e os dois contam a mesma história.
 
A linguagem visual é reta: nenhum canto arredondado, papel off-white `#F2F2EC`, grafite `#141416` e ciano `#00AEEF` só nos detalhes.
 
---
 
## ⚡ 02. RECORTE & COMPOSIÇÃO // FUNCIONALIDADES
 
* **Texto com Lacunas:** Escreva até 100 caracteres e escolha o que marca cada espaço: parênteses, colchetes, chaves, asteriscos ou nada.
* **Recortes na Própria Foto:** Quadrado, círculo, triângulo ou estrela. A peça muda no texto conforme o recorte anda pela imagem.
* **Enquadramento Livre:** Pan e zoom de até 3×, sempre com a foto cobrindo a área inteira.
* **Tipografia Editorial:** Quatro fontes, três alinhamentos e ajuste automático para a frase nunca vazar da página.
* **Cor:** Paleta extraída da foto, amostras com acentos CMYK e RGB, campo hexadecimal e inversão em um toque.
* **Acabamento & Impressão:**
  * **Acabamento:** Recorte limpo, linha tracejada de corte ou adesivo com borda e sombra.
  * **Impressão:** Grão ajustável, P&B, duotone e meio-tom.
* **Estilos Prontos:** *Zine*, *Capa*, *Minimal* e *CMYK* mudam o visual sem tocar na foto, no texto ou no enquadramento.
* **Formatos:** 1:1, 9:16 e 16:9, na vertical ou na horizontal, com o texto ou a imagem primeiro.
* **Exportação:** PNG em alta resolução, gerado pelo mesmo desenho da prévia.
* **Feito para o Celular:** Instala na tela inicial e abre como um app, sem a barra do navegador. As ferramentas ficam em uma barra inferior que desliza para o lado, com alvos de toque de pelo menos 44 px e respeito à área segura do iOS.
 
---
 
## 🎛️ 03. CONTROLES & NAVEGAÇÃO
 
| Ação | Como fazer | O que acontece |
| :--- | :---: | :--- |
| **Mover um recorte** | Arrastar o recorte na foto | A peça correspondente muda no texto |
| **Mover a foto** | Arrastar a foto | O enquadramento acompanha, sem bordas vazias |
| **Aproximar** | Dois dedos | Zoom de até 3× |
| **Resetar o enquadramento** | Toque duplo | Volta ao enquadramento original |
| **Randomizar** | Botão na barra inferior | Embaralha a posição dos recortes até surgir uma composição que você não teria planejado |
| **Salvar no iPhone** | Pressionar e segurar a arte exportada | A arte abre em tela cheia e vai para o app Fotos |
 
---
 
## 🛡️ 04. PRIVACIDADE & CUIDADO TÉCNICO
 
1. **A foto não sai do aparelho:** Leitura, recorte, efeitos e exportação acontecem no navegador. Não há servidor recebendo imagens, nem conta para criar.
2. **Fontes junto com o app:** As quatro famílias são servidas pelo próprio site, sem chamadas a serviços externos.
3. **Memória sob controle:** Fotos grandes são reduzidas antes do uso e a exportação respeita limites seguros de canvas para o iOS.
4. **Limpeza automática:** Os endereços temporários são liberados depois da leitura da foto, do download e do fechamento da prévia exportada.
5. **Erros sem surpresa:** Se a imagem não puder ser aberta, o app avisa e mantém o que já estava na tela.
 
---
 
## 🛠️ 05. ESPECIFICAÇÕES TÉCNICAS // TECH STACK
 
* **Core:** React 19 + TypeScript 6 + Vite 8
* **Imagem:** Canvas 2D na prévia e no PNG
* **Estado:** Zustand 5
* **Motion:** GSAP 3 na transição entre formatos
* **Estilização:** styled-components 6 + React Icons (Phosphor) + Fontsource para as fontes locais
* **Qualidade:** ESLint 10 + typescript-eslint 8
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
 
