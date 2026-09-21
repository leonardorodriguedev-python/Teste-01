# Manual do operador

## 1. Preparação segura

Use Node.js 24 LTS e pnpm. Copie `.env.example` para `.env` e preencha apenas na máquina da operação. Crie a chave em <https://platform.openai.com/api-keys>, de preferência em um projeto separado, com permissão **Restricted**. Em **Settings → Limits**, defina também um limite mensal rígido. Os nomes exatos e fixos dos modelos devem ser informados em `OPENAI_MODEL` e `OPENAI_MODEL_FAST`.

Se uma chave vazar, pause a operação, revogue-a imediatamente no provedor, crie outra, atualize `.env` e examine o log de auditoria. Nunca envie `.env`, banco, perfil do Chrome ou capturas para o Git.

## 2. Chrome dedicado

A porta de depuração dá controle total sobre a sessão logada. Mantenha-a em `127.0.0.1`, nunca em `0.0.0.0` e nunca use uma máquina compartilhada. Feche todo Chrome antes do comando, use o diretório dedicado configurado e entre no Instagram manualmente uma única vez.

**macOS**

```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 --user-data-dir="$PWD/.chrome-profile"
```

**Linux**

```bash
google-chrome --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 --user-data-dir="$PWD/.chrome-profile"
```

**Windows (PowerShell)**

```powershell
& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 --user-data-dir="$PWD\.chrome-profile"
```

O agente cria e fecha sua própria aba, não traz janelas para a frente e não inicia outro Chrome se a conexão CDP falhar. O perfil deve ficar protegido pelas permissões do sistema e por criptografia de disco.

## 3. Instalação e execução

Na raiz do projeto, execute:

```bash
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm dev
```

Edite `.env` antes da migração e mantenha `DATABASE_URL=data/app.db` para a instalação local padrão. O último comando sobe painel e worker juntos. Aguarde as mensagens `Ready` e `worker_started`, então acesse <http://localhost:3000>.

Em outro terminal, confirme que painel, banco e configuração foram carregados:

```bash
curl -s http://localhost:3000/api/health
```

O campo `status` deve ser `ok`. `openAiConfigured` e `metaConfigured` só ficam `true` depois que todas as respectivas credenciais forem preenchidas; a resposta nunca exibe os segredos.

Para pausar manualmente:

```bash
sqlite3 data/app.db "INSERT OR REPLACE INTO settings VALUES('paused','operator',datetime('now'));"
```

Para retomar:

```bash
sqlite3 data/app.db "DELETE FROM settings WHERE key='paused';"
```

### Teste local sem enviar mensagens

Execute a suíte automatizada antes de conectar uma conta:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

Esses testes usam banco temporário e não enviam DMs. O modo `dryRun` da integração de navegador também bloqueia o Enter final e registra somente o evento `browser_dry_run`.

O painel não possui dados de demonstração automáticos. Uma tela vazia após a primeira inicialização é esperada; leads entram pelo processo de descoberta/worker ou por integrações. Não use uma conta pessoal para o piloto.

## 4. Meta e operação gradual

Cadastre o webhook HTTPS da rota `/api/webhooks/instagram`, configure as credenciais no `.env` e assine os campos de mensagens aplicáveis no painel Meta. Faça primeiro a simulação automatizada. Depois execute um dry-run local, no qual a navegação real ocorre mas o envio final fica bloqueado. Um smoke test real, limitado a um perfil autorizado, só deve ocorrer após autorização explícita do operador. Aumente o volume apenas se não houver alertas.

O endereço `localhost` não pode receber webhooks da Meta. Publique temporariamente **apenas** a rota do webhook por um túnel HTTPS autenticado e mantenha painel, banco e porta CDP inacessíveis pela internet. A URL de callback será `https://SEU-ENDERECO/api/webhooks/instagram`; use em Meta o mesmo valor de `INSTAGRAM_WEBHOOK_VERIFY_TOKEN` definido no `.env`.

Para operar de verdade, mantenha simultaneamente: Chrome dedicado aberto, `pnpm dev` em execução, webhook HTTPS alcançável e credenciais Meta/OpenAI válidas. A primeira DM requer o Chrome; somente depois da resposta recebida e validada pelo webhook a API oficial assume o fio.

Sem `affiliateTopics` e `affiliateGroupLink`, o funil de afiliados permanece deliberadamente sem abordagem. Isso impede que o sistema invente uma oferta ausente.

## 5. Backup e restauração

Execute `pnpm backup` regularmente. Para restaurar, pause painel e worker, copie o arquivo escolhido de `backups/` para o caminho de `DATABASE_URL`, execute `PRAGMA integrity_check;` com `sqlite3` e reinicie. WAL, espera por bloqueio, jobs persistidos e recuperação de locks antigos protegem o reinício; ainda assim, guarde backups em volume criptografado.

## Limitações verificadas

A integração foi projetada conservadoramente: primeira abordagem somente no navegador; a API oficial assume a conversa depois do evento de entrada; janela, elegibilidade, opt-out e propriedade são revalidados antes do envio. Se a API, webhook ou janela não estiver disponível, a conversa vai para exceção — o navegador não é usado como contorno. Confirme as permissões e políticas vigentes na documentação oficial da Meta antes do piloto, pois elas podem mudar.
