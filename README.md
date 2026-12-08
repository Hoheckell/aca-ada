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
