# Ligar o Intervals.icu no EZ

Ponto de partida para uma conversa nova. Escrito em 2026-12-27, com o código em `632dff5`.
Referência técnica: [intervals-icu.md](intervals-icu.md).

## Resumo

A integração **já está escrita e testada com um Intervals.icu simulado**, no commit `9a642a3`. Ela fica
escondida até o servidor ter as chaves. O trabalho agora é ligar, testar com uma conta real e corrigir o
que aparecer. Não é para reescrever.

Objetivo: o atleta conecta a conta dele uma vez, e os treinos que o coach marca, move, edita ou apaga
vão sozinhos para o calendário do Intervals.icu e, de lá, para o relógio.

## Situação

| Item | Estado |
|---|---|
| Aprovação do app no Intervals.icu | Informada pelo Murillo em 2026-12-27. Falta conferir na página do app |
| Código (servidor, tela do atleta, textos PT/EN) | Pronto, em `main` |
| Testes | 34 passam em `watch`, `intervalsWorkout` e `user-account`. O typecheck não mostrou erros |
| Chaves `INTERVALS_*` no Vercel (Production) | **Não existem ainda** |
| Política de privacidade | **Rascunho**, com campos entre colchetes e sem citar o Intervals.icu |
| Teste com conta e relógio reais | Sem registro no repositório |

## O que já existe

- `api/watch.js`: ações `status`, `start`, `finish`, `disconnect` e `sync`.
- `api/_lib/intervals.js`: chamadas ao Intervals.icu. Escopos `CALENDAR:WRITE,SETTINGS:READ`.
- `api/_lib/watchConnection.js`: desconectar. `api/user-account.js` também o importa.
- `src/utils/intervalsWorkout.ts`: converte o treino para o texto do Intervals.icu. Depois de mudar,
  rodar `npm run bundle:watch`, que gera `api/_lib/intervalsWorkout.js`.
- `src/services/watchService.ts` e `src/pages/athlete/Watch.tsx`: app e tela `/athlete/watch`.
- `scripts/intervals/test-send.ts`: manda um treino de cada esporte para a sua própria conta.
- O token fica em `watchConnections/{uid}`, fechado para o app pelas regras do Firestore.

## Passo a passo

### 1. Murillo: conferir o app no Intervals.icu

Em https://intervals.icu/settings/apps, clicar em **Manage App**:

- [ ] A etiqueta "Pending" sumiu. Enquanto ela existir, a conexão não funciona.
- [ ] O redirect cadastrado é exatamente `https://www.edgarzanin.com/athlete/watch`.
- [ ] O app tem logo.

### 2. Murillo: pôr as chaves no Vercel

Em Settings → Environment Variables, só em **Production**:

- [ ] `INTERVALS_CLIENT_ID`
- [ ] `INTERVALS_CLIENT_SECRET` (marcar como sensível)
- [ ] `INTERVALS_REDIRECT_URI` = `https://www.edgarzanin.com/athlete/watch`

**O secret não vai no chat, no código, no commit nem neste arquivo.**

As chaves só valem depois de um novo deploy, e **esse deploy mostra o Relógio para todos os atletas**.
Não há como liberar só para um. Fazer os passos 3 e 4 antes, ou decidir na conversa nova se vale
liberar primeiro só para uma conta de teste.

### 3. Política de privacidade, antes de atletas conectarem

Seção `privacy` de `src/translations/pt.json` e `en.json`:

- [ ] Preencher os campos entre colchetes (responsável, contato, prazos, bases legais). Só o Murillo e o
      Edgar têm essas respostas; não inventar.
- [x] Citar o Intervals.icu (rascunho escrito em 2026-12-27, por revisar): o EZ envia os treinos planejados e lê a frequência cardíaca de limiar e
      quais relógios estão ligados. Só acontece se o atleta conectar, e ele pode desconectar.
- [ ] Revisão do Murillo e do Edgar, se possível com assessoria jurídica.

### 4. Corrigir no código antes de ligar

Corrigido no código em 2026-12-27. Falta publicar e conferir com uma conta real.

- [x] **Permissão parcial.** O atleta escolhe quais permissões dar. `exchangeCode` ignora o campo `scope`
      da resposta. Sem `CALENDAR:WRITE`, a conexão pode ser salva e falhar no envio. Conferir o `scope` e
      explicar o que faltou.
- [x] **Atleta recusou.** O Intervals.icu volta com `?error=access_denied`. A tela ignora e não avisa.
- [x] **Muitos atletas de uma vez.** `sync` roda até 100 atletas em paralelo, e o limite informado no
      fórum é de cerca de 10 chamadas por segundo por IP. Pôr uma fila pequena e tratar a resposta 429.
      Hoje, o que falha só é reenviado numa próxima sincronização, como quando o atleta abre o app.
- [x] Testes em `tests/api/watch.test.ts` para a permissão parcial e o limite de chamadas. A recusa só existe na
      tela: foi conferida no navegador com o servidor simulado, sem teste automático.

### 5. Testar de verdade, com uma conta do próprio Murillo

Dá para ver antes como os treinos chegam, sem as chaves do app (usa a chave pessoal do Intervals.icu, que
o script pede sem mostrar na tela):

```bash
npx vite-node scripts/intervals/test-send.ts
```

Depois do deploy:

- [ ] Conectar em `/athlete/watch` e ver "conectado", com a marca do relógio.
- [ ] Corrida, bike, natação e força chegam ao calendário com etapas e zonas certas.
- [ ] Mover, editar e apagar um treino como coach muda o calendário.
- [ ] Um treino concluído continua no calendário.
- [ ] O treino chega ao relógio.
- [ ] Recusar a permissão mostra um aviso claro.
- [ ] Desconectar tira os treinos futuros e mantém os que já passaram.
- [ ] Tirar o acesso pelo lado do Intervals.icu mostra "A conexão parou".
- [ ] Repetir no iPhone com o app instalado na tela de início: conferir se a volta do Intervals.icu
      abre o EZ com o atleta logado.

### 6. Liberar

- [ ] Começar com um ou dois atletas avisados pelo Edgar e olhar os logs de `/api/watch`.
- [ ] Depois, avisar os outros.
- [ ] Opcional: pedir a listagem pública a support@intervals.icu. Não é preciso para usar.

Para desligar: apagar as três variáveis e fazer um novo deploy. O recurso some do app, mas os treinos já
enviados e as conexões salvas continuam. Para limpar tudo, os atletas desconectam antes.

## Fatos da API

- O código da volta vale 2 minutos.
- O Intervals.icu usa só token de acesso, sem token de renovação.
- `bulk-delete` por `external_id` só apaga eventos criados pelo próprio app. O EZ usa `ez-<id>`.
- Marcas que o código reconhece: Garmin, Suunto, Coros, Wahoo, Amazfit, Huawei e Zwift. Não há campo
  equivalente para a Polar na documentação da API.
- Uso comercial é permitido, sem taxa nem limite de usuários, segundo o criador do Intervals.icu no
  fórum em 2026-11-15.
- **Teste em `localhost`:** o Intervals.icu aceita, mas exige mandar o mesmo `redirect_uri` ao trocar o
  código, e `exchangeCode` não manda. O `npm run dev` sozinho também não serve `/api`.

## Fora desta etapa

Marcar o treino como feito no EZ quando o atleta termina no relógio. Precisaria de:

- escopo `ACTIVITY:READ`, com os atletas conectando de novo;
- guardar o id do atleta no Intervals.icu, que hoje não é salvo;
- um endereço para receber webhooks, conferindo o secret que vem no aviso;
- confirmar o que vale para atividades da Garmin. Atividades do Strava não saem pela API.

## Fontes

- [OAuth do Intervals.icu](https://forum.intervals.icu/t/intervals-icu-oauth-support/2759)
- [Guia de integração e webhooks](https://forum.intervals.icu/t/intervals-icu-api-integration-cookbook/80090)
- [Documentação da API](https://intervals.icu/api-docs.html)
- [Termos da API](https://www.intervals.icu/api-terms/) (não lidos ainda: ler antes de liberar)
