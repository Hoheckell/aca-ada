# A Caçada Noturna

Microgerenciador de sobrevivência gótico (React + Vite no front, Express no back, narrativa via Gemini).

## Execução local

Requisitos: Node.js 22+ e npm 10+.

```bash
npm install
cp .env.example .env.local   # edite os valores
npm run dev                  # http://localhost:3000
```

### Variáveis de ambiente (`.env.local` ou `.env`)

| Variável         | Padrão    | Descrição |
|------------------|-----------|-----------|
| `GEMINI_API_KEY` | (vazia)   | Chave da API Gemini. Sem ela, o servidor usa uma narrativa local determinística e o jogo funciona normalmente. |
| `PORT`           | `3000`    | Porta do servidor. |
| `HOST`           | `0.0.0.0` | Interface de escuta (`127.0.0.1` = somente esta máquina). |

`.env.local` tem precedência sobre `.env`. Nenhum dos dois é versionado.

## Scripts

| Comando         | O que faz |
|-----------------|-----------|
| `npm run dev`   | Servidor Express + Vite em modo desenvolvimento |
| `npm run build` | Gera o front em `dist/` |
| `npm start`     | Serve `dist/` em modo produção (rode `build` antes) |
| `npm test`      | Testes (node:test via tsx) |
| `npm run lint`  | Typecheck (`tsc --noEmit`) |

## Deploy (produção)

Site: https://acacada.gygaweb.com.br — nginx (HTTPS/Let's Encrypt) → Express em `127.0.0.1:3200`, gerenciado pelo PM2 (processo `acacada`).

Pré-requisito: `cp .env.deploy.example .env.deploy` e preencher host, usuário e porta SSH (arquivo não versionado).

```bash
scripts/deploy.sh            # deploy do HEAD (só o que está commitado)
scripts/deploy.sh <ref>      # deploy de um commit/branch/tag específico
scripts/deploy.sh rollback   # volta para a release anterior
scripts/deploy.sh setup      # configuração inicial do servidor (já executada)
```

Cada deploy cria `releases/<data>-<sha>` em `/var/www/acacada.gygaweb.com.br`, roda `npm ci` + build, troca o link `current`, recarrega o PM2 e verifica `/api/health`; se falhar, volta sozinho para a release anterior. As 5 últimas releases são mantidas.

Segredos ficam em `/var/www/acacada.gygaweb.com.br/shared/.env` no servidor (ex.: `GEMINI_API_KEY`). Depois de editar: `pm2 reload acacada --update-env`.
