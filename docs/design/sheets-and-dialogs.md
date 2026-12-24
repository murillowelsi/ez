# Janelas, menus e confirmações

Vale para o portal do coach e o do atleta. No celular a janela sobe de baixo; no desktop abre no centro.
O site público e o Raise Your Hands têm desenho próprio e ficam de fora.

## Qual usar

| Quando | Componente | Tem X? |
|---|---|---|
| Formulário, lista ou conteúdo | `ResponsiveModal` | Sempre |
| Opções de um item (⋮) | `ActionMenu` | No celular, sim. No desktop é um menu suspenso e fecha ao clicar fora |
| Pergunta antes de agir | `ResponsiveConfirm` | Não: tem Cancelar. Com uma segunda resposta (`alternative`), o X entra no lugar do Cancelar: nunca três botões |

## Cabeçalho

- Título à esquerda, X à direita (`CloseButton`). Descrição opcional embaixo do título.
- Toda janela tem título visível.

## Tamanhos no desktop (`size`)

| `size` | Largura | Para |
|---|---|---|
| `sm` | 28rem | Escolha curta, um campo, confirmação |
| `md` (padrão) | 36rem | Formulários |
| `lg` | 44rem | Listas longas, detalhes |
| `xl` | 56rem | Duas colunas |

Não defina largura com `className`.

## Botões (`ModalActions`)

- 44px de altura. Um botão ocupa a linha toda; dois dividem a linha; se o texto não couber, empilham.
- A ação principal, dourada, fica à direita ou em cima. No código ela vem por último.
- Sem "Cancelar" nem "Fechar" numa janela com X.
- Ação que apaga: texto vermelho dentro de um formulário, botão vermelho na confirmação.
- Se o conteúdo rola, os botões vão em `footer` e ficam sempre visíveis.
- O rodapé e o cabeçalho levam `data-glass-layer`: sem isso o vidro dos botões se funde com o que rola por baixo.

## Conteúdo

- A margem é da janela. Não some `p-*` por dentro.
- Campos e botões dentro da janela já saem em vidro.

## Exceção

- Novo post no celular ocupa a tela inteira, como a sessão de treino: X à esquerda, título no centro, um botão principal embaixo.
- Comentários no celular são uma tela inteira igual ao chat: voltar à esquerda, título no centro e o campo colado no teclado.

O lint impede importar `ui/drawer`, `ui/dialog`, `ui/alert-dialog` e `ui/sheet` direto numa tela.
