# Caderno — acompanhamento escolar

Protótipo baseado na proposta de atividade extensionista: professor cadastra alunos, disciplinas, matrículas e notas; aluno consulta sua grade e suas notas. Vue 3, componentes no padrão shadcn-vue/Reka UI, Worker e D1. A média exibida é aritmética simples (sem pesos ou regra de aprovação).

## Rodar localmente

Com Node.js 24 e pnpm, instale as dependências uma vez com `pnpm install`.
Depois, execute `pnpm dev` e abra <http://127.0.0.1:5173>.

Em **Configurar primeiro acesso**, use o código local `caderno-local` e
crie a conta de professor. A API usa o SQLite em `dev/.data/`, que mantém
os dados entre reinícios. O servidor de desenvolvimento usa apenas a
interface de rede local e não exige credenciais da Cloudflare.

Execute `pnpm check` para verificar lint, formatação, tipos e build.
Use `pnpm format` para aplicar a formatação.

## Desenvolvimento e publicação

Requer Node, pnpm e acesso à conta Cloudflare. As rotas `/api/*` vão ao Worker; os demais arquivos estáticos são servidos diretamente, como nos mapas.

1. `pnpm install`
2. `pnpm exec wrangler login`
3. `pnpm exec wrangler d1 create acompanhamento-escolar` e substituir `REPLACE_WITH_DATABASE_ID` em `wrangler.jsonc` pelo ID retornado.
4. `pnpm exec wrangler d1 migrations apply acompanhamento-escolar --remote`
5. `pnpm exec wrangler secret put BOOTSTRAP_SECRET` e definir uma chave longa e aleatória para o primeiro acesso.
6. `pnpm deploy` e abrir o endereço workers.dev informado.
7. Em “Configurar primeiro acesso”, inserir a chave e criar a conta inicial de professor. Depois, remover o segredo com `pnpm exec wrangler secret delete BOOTSTRAP_SECRET`.

A conta inicial é única. A senha de cada aluno é definida pelo professor no cadastro. A versão atual não oferece recuperação ou alteração de senha, edição ou exclusão de notas, nem gestão de outros professores. O endereço de produção e domínio personalizado precisam ser definidos. Limites gratuitos dependem do uso e das condições vigentes da Cloudflare.
