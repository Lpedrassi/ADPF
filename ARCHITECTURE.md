# Arquitetura de Software — Igreja App

# 1. Visão geral

O projeto utiliza uma arquitetura de Monólito Modular, construída com Next.js, TypeScript e App Router.

O objetivo é manter frontend e backend dentro da mesma aplicação, organizados por módulos de negócio independentes e com responsabilidades bem definidas.

A arquitetura busca:

- Separar as responsabilidades da aplicação.
- Evitar acoplamento entre módulos.
- Facilitar manutenção e evolução do sistema.
- Permitir que diferentes desenvolvedores trabalhem em módulos distintos.
- Manter uma estrutura simples, sem complexidade arquitetural desnecessária.

## 1.1. Princípios arquiteturais

1. Organização por domínio de negócio.
1. Separação entre apresentação, regras de negócio e infraestrutura.
1. Comunicação entre módulos por interfaces públicas.
1. Centralização das regras de negócio nos Services.
1. Centralização da persistência nos Repositories.
1. Validação dos dados antes da execução das operações.
1. Segurança e autorização sempre verificadas no servidor.

# 2. Stack tecnológica

| Responsabilidade | Tecnologia |
|--|--|
| Framework | Next.js |
| Roteamento | App Router |
| Linguagem | TypeScript |
| Interface | React |
| Estilização | Tailwind CSS |
| Componentes | shadcn/ui |
| Validação | Zod |
| Formulários | React Hook Form |
| ORM | Drizzle ORM |
| Banco de dados | PostgreSQL |
| Autenticação | Auth.js |
| Testes unitários | Vitest |
| Testes E2E | Playwright |

# 3. Estrutura de pastas

```text
igreja-app/
│
├── public/
│   ├── images/
│   ├── icons/
│   └── fonts/
│
├── src/
│   │
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   │
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── membros/
│   │   │   │   └── page.tsx
│   │   │   ├── congregacoes/
│   │   │   │   └── page.tsx
│   │   │   ├── ministerios/
│   │   │   │   └── page.tsx
│   │   │   ├── eventos/
│   │   │   │   └── page.tsx
│   │   │   └── financeiro/
│   │   │       └── page.tsx
│   │   │
│   │   ├── api/
│   │   │   └── health/
│   │   │       └── route.ts
│   │   │
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── not-found.tsx
│   │
│   ├── modules/
│   │   ├── users/
│   │   ├── members/
│   │   ├── congregations/
│   │   ├── ministries/
│   │   ├── events/
│   │   ├── cells/
│   │   ├── finance/
│   │   ├── attendance/
│   │   └── pastoral/
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── feedback/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── types/
│   │   └── validators/
│   │
│   ├── infrastructure/
│   │   ├── container/
│   │   │   ├── members.container.ts
│   │   │   ├── index.ts
│   │   ├── database/
│   │   │   ├── db.ts
│   │   │   ├── schema/
│   │   │   └── repositories/
│   │   ├── auth/
│   │   ├── storage/
│   │   ├── email/
│   │   └── logger/
│   │
│   ├── lib/
│   │   └── utils.ts
│   │
│   └── middleware.ts
│
├── drizzle/
│   ├── migrations/
│
├── drizzle.config.ts
|
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── .env
├── .env.example
├── next.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

Cada módulo de negócio segue inicialmente a seguinte estrutura:

```text
modules/
└── members/
    ├── components/
    │   ├── members-list.tsx
    │   ├── member-form.tsx
    │   └── member-card.tsx
    │
    ├── schemas/
    │   └── member.schema.ts
    │
    ├── services/
    │   ├── create-member.service.ts
    │   ├── update-member.service.ts
    │   └── list-members.service.ts
    │
    ├── repositories/
    │   └── member.repository.ts
    │
    ├── actions/
    │   └── member.actions.ts
    │
    ├── types/
    │   └── member.types.ts
    │
    └── index.ts
```

Os módulos podem possuir arquivos adicionais conforme a necessidade do domínio. Não é obrigatório criar pastas ou arquivos vazios.

# 4. Responsabilidades das camadas

## 4.1. App — Camada de apresentação

**Diretório:** src/app/

Responsável por controlar as rotas e a composição das páginas da aplicação.

Contém:

Páginas (page.tsx).
Layouts (layout.tsx).
Rotas HTTP (route.ts).
Arquivos globais de configuração visual.

**Regra:** as páginas devem ser simples. Não devem conter regras de negócio, consultas diretas ao banco ou operações complexas.

Exemplo:

```tsx
// src/app/(dashboard)/membros/page.tsx

import { MembersPage } from "@/modules/members";

export default function Page() {
  return <MembersPage />;
}
```

A página importa o componente público do módulo e delega a ele a responsabilidade de apresentar a funcionalidade.

## 4.2. Modules — Camada de negócio

**Diretório:** src/modules/

Contém os módulos que representam os domínios funcionais da aplicação.

Cada módulo é responsável pelas próprias regras, validações, componentes e operações.

**Components**

Responsável pelos componentes específicos do módulo.

Exemplos:

- Formulário de membros.
- Listagem de membros.
- Detalhes de um membro.

Não deve conter acesso direto ao banco de dados.

**Schemas**

Responsável pela validação dos dados de entrada, utilizando Zod.

Exemplo:

```ts
// member.schema.ts

import { z } from "zod";

export const createMemberSchema = z.object({
  name: z.string().min(3),
  email: z.email().optional(),
});
```

**Services**

Responsável pelas regras de negócio e casos de uso.

Exemplos:

- Criar membro.
- Atualizar cadastro.
- Listar membros.
- Desativar membro.

O Service coordena a execução da operação e utiliza os Repositories quando precisa persistir ou consultar dados.

Não deve depender de componentes React ou de objetos específicos da interface.

**Repositories**

Responsável por abstrair o acesso e a persistência dos dados.

Exemplos:

- Buscar membro por ID.
- Listar membros.
- Criar registro.
- Atualizar registro.
- Excluir ou desativar registro.

O Repository não deve decidir regras de negócio. Sua responsabilidade é trabalhar com os dados.

**Actions**

Responsável por disponibilizar operações do módulo ao frontend por meio de Server Actions do Next.js.

Exemplos:

- Receber dados de um formulário.
- Validar a entrada.
- Verificar autenticação e autorização.
- Executar um Service.
- Retornar o resultado da operação.

As Actions devem ser tratadas como pontos de entrada externos e validar novamente os dados recebidos.

**Types**

Contém os tipos e contratos específicos do módulo.

**Index**

Arquivo responsável por definir a API pública do módulo.

Exemplo:

```ts
// modules/members/index.ts

export { MembersPage } from "./components/members-page";
export { MemberForm } from "./components/member-form";
```

Outros módulos e a camada App devem consumir somente aquilo que o módulo decidiu disponibilizar publicamente.

## 4.3. Shared — Recursos compartilhados

**Diretório:** src/shared/

Contém recursos genéricos que podem ser utilizados por diferentes módulos.

Exemplos:

- Botões.
- Inputs.
- Modais.
- Tabelas.
- Hooks genéricos.
- Funções de formatação.
- Tipos compartilhados.
- Validadores genéricos.

**Regra:** não colocar regras específicas de membros, congregações, ministérios ou finanças nesta camada.

## 4.4. Infrastructure — Infraestrutura

**Diretório:** src/infrastructure/

Responsável pelas implementações técnicas e integrações externas.

Contém:

- Conexão com o banco de dados.
- Configuração do Drizzle ORM.
- Implementações de persistência.
- Autenticação.
- Armazenamento de arquivos.
- Envio de e-mails.
- Logs.

Essa camada concentra detalhes técnicos que não devem ficar espalhados pelos módulos.

## 4.5. Drizzle - Banco de dados e migrations

O Drizzle ORM será utilizado como ferramenta de comunicação entre a aplicação e o PostgreSQL.

Responsabilidades:

- Definir os schemas das tabelas.
- Definir relacionamentos.
- Executar consultas.
- Gerenciar migrations.
- Garantir tipagem das operações de banco.

Os schemas do Drizzle ficarão em: ```src/infrastructure/database/schema/```

As migrations ficarão em: ```drizzle/migrations/```

O arquivo drizzle.config.ts será responsável pelas configurações da ferramenta.

# 5. Multi-tenancy — Isolamento por congregação

## 5.1. Decisão arquitetural

O sistema utilizará apenas o conceito de Congregation para representar cada igreja cadastrada.

Não será implementada uma entidade Organization neste momento.

Adotaremos o modelo:

**Single Database, Shared Schema, Tenant Isolation.**

Isso significa:

- Um único banco de dados PostgreSQL.
- Uma única aplicação Next.js.
- Todas as congregações compartilham a mesma estrutura de tabelas.
- Os registros possuem identificação da congregação por congregationId.
- Os dados são isolados logicamente por congregação.

## 5.2. Hierarquia

```text
Sistema Igreja App
│
├── Congregation (Igreja Central)
│   ├── Users
│   ├── Members
│   ├── Ministries
│   ├── Cells
│   ├── Events
│   └── Finance
│
├── Congregation (Igreja Zona Sul)
│   ├── Users
│   ├── Members
│   ├── Ministries
│   ├── Cells
│   ├── Events
│   └── Finance
│
└── Congregation (Igreja Zona Norte)
    ├── Users
    ├── Members
    ├── Ministries
    ├── Cells
    ├── Events
    └── Finance
```

## 5.3. Regras de isolamento

| Informação | Escopo |
|--|--|
| Congregações | Global |
| Usuários | Global, com vínculos de acesso |
| Membros | Congregação |
| Ministérios | Congregação |
| Células | Congregação |
| Eventos | Congregação |
| Financeiro | Congregação |
| Presenças | Congregação |

Uma informação somente poderá ser compartilhada entre congregações quando existir uma regra de negócio explícita permitindo isso.

**Regra fundamental:** toda consulta ou operação sobre dados de uma congregação deve considerar o congregationId autorizado no contexto da requisição.

Nunca confiar em um identificador enviado pelo frontend sem validar a autorização.

## 5.4. Exemplo de estrutura de dados

```text
Congregation
    |
    ├── Members
    ├── Ministries
    ├── Cells
    ├── Events
    ├── Finance
    └── CongregationUser
             |
             └── User
```

As entidades operacionais devem possuir relacionamento com a congregação correspondente.

# 6. Controle de acesso — RBAC

## 6.1. Decisão arquitetural

O sistema utilizará RBAC (Role-Based Access Control), com permissões atribuídas por congregação.

Um usuário poderá possuir acesso a uma ou mais congregações, com diferentes níveis de permissão.

## 6.2. Perfis de acesso

| Perfil | Escopo | Permissões |
|--|--|--|
| Super Admin | Global | Acesso a todas as congregações |
| Admin | Congregação | Administração completa da própria igreja |
| Manager | Congregação | Gerenciamento dos módulos autorizados |
| Viewer | Congregação | Somente visualização |

O perfil Manager poderá ter permissões específicas, por exemplo:

- Gerenciar membros.
- Gerenciar eventos.
- Gerenciar ministérios.
- Consultar financeiro.

## 6.3. Relacionamento entre usuários e congregações

Um usuário poderá ter acesso a uma ou mais congregações.

Exemplo:

| Usuário | Igreja Central | Zona Sul | Zona Norte |
|--|--|--|--|
| João | Admin | Admin | Admin |
| Maria | Admin | Sem acesso | Sem acesso |
| Pedro | Sem acesso | Manager | Sem acesso |
| Ana | Viewer | Sem acesso | Viewer |

## 6.4. Estrutura de relacionamento

```text
User
  |
  └── CongregationUser
          |
          ├── Congregation
          ├── Role
          └── Permissions
```

A entidade CongregationUser será responsável por relacionar usuários às congregações e definir seus respectivos níveis de acesso.

O Super Admin terá acesso global, sem precisar estar vinculado a uma congregação específica.

## 6.5. Regras de autorização

1. Toda operação protegida deve verificar a autenticação.
1. Toda operação deve verificar a autorização correspondente.
1. O usuário deve possuir vínculo válido com a congregação acessada, exceto quando possuir permissão 1. global.
1. O frontend não é responsável por garantir a segurança.
1. As permissões devem ser verificadas no backend.
1. A alteração do contexto de congregação deve validar se o usuário possui acesso à unidade 1. selecionada.

# 7. Repository Pattern — Contratos e implementações

## 7.1. Decisão arquitetural

Adotaremos o princípio da Inversão de Dependência (DIP).

Os contratos dos Repositories ficarão dentro dos respectivos módulos de negócio.

As implementações concretas ficarão na camada de infraestrutura.

Essa decisão permite que as regras de negócio não dependam diretamente do Drizzle ORM ou de qualquer tecnologia de persistência.

## 7.2. Responsabilidades

| Local | Responsabilidade |
|--|--|
| Modules / repositories | Definir contratos e interfaces |
| Infrastructure / repositories | Implementar os contratos |
| Services | Executar regras de negócio |
| Actions | Receber requisições e chamar os Services |
| Drizzle | Executar operações no banco |

## 7.3. Estrutura de pastas

```text
src/
│
├── modules/
│   │
│   └── members/
│       ├── components/
│       ├── schemas/
│       ├── services/
│       │   └── create-member.service.ts
│       │
│       ├── repositories/
│       │   └── member.repository.ts
│       │
│       ├── actions/
│       ├── types/
│       └── index.ts
│
└── infrastructure/
    │
    └── database/
        ├── db.ts
        │
        ├── schema/
        │   ├── index.ts
        │   ├── members.schema.ts
        │   └── congregations.schema.ts
        │
        └── repositories/
            └── drizzle-member.repository.ts
```

# 7.4. Contrato do Repository

O módulo de membros define aquilo de que precisa, sem conhecer a implementação.

Arquivo:

```src/modules/members/repositories/member.repository.ts```

```ts
import type { Member } from "../types/member.types";

export interface MemberRepository {
  create(data: {
    name: string;
    email?: string;
    congregationId: string;
  }): Promise<Member>;

  findById(
    id: string,
    congregationId: string
  ): Promise<Member | null>;

  findMany(
    congregationId: string
  ): Promise<Member[]>;
}
```

Esse arquivo define um contrato.

Ele não importa Drizzle e não conhece detalhes do banco de dados.

## 7.5. Implementação do Repository

A infraestrutura implementa o contrato utilizando Drizzle ORM.

Arquivo:

```src/infrastructure/database/repositories/drizzle-member.repository.ts```

```ts
import { eq, and } from "drizzle-orm";

import { db } from "../db";
import { members } from "../schema/members.schema";

import type { MemberRepository } from "@/modules/members/repositories/member.repository";

export class DrizzleMemberRepository implements MemberRepository {
  async create(data: {
    name: string;
    email?: string;
    congregationId: string;
  }) {
    const [member] = await db
      .insert(members)
      .values(data)
      .returning();

    return member;
  }

  async findById(
    id: string,
    congregationId: string
  ) {
    const [member] = await db
      .select()
      .from(members)
      .where(
        and(
          eq(members.id, id),
          eq(members.congregationId, congregationId)
        )
      )
      .limit(1);

    return member ?? null;
  }

  async findMany(congregationId: string) {
    return db
      .select()
      .from(members)
      .where(eq(members.congregationId, congregationId));
  }
}
```

Na implementação real, as operações também deverão respeitar o contexto autenticado e as permissões do usuário.

## 7.6. Service utilizando o contrato

O Service recebe a dependência por injeção, sem conhecer a implementação concreta.

Arquivo:

```src/modules/members/services/create-member.service.ts```


```ts
import type { MemberRepository } from "../repositories/member.repository";

interface CreateMemberInput {
  name: string;
  email?: string;
  congregationId: string;
}

export class CreateMemberService {
  constructor(
    private readonly memberRepository: MemberRepository
  ) {}

  async execute(data: CreateMemberInput) {
    return this.memberRepository.create(data);
  }
}
```

## 7.7. Injeção da implementação

A composição das dependências acontecerá em um ponto de composição da aplicação.

Exemplo:

```ts
import { DrizzleMemberRepository } from "@/infrastructure/database/repositories/drizzle-member.repository";

import { CreateMemberService } from "@/modules/members/services/create-member.service";

const memberRepository = new DrizzleMemberRepository();

export const createMemberService =
  new CreateMemberService(memberRepository);
```

Assim, o Service conhece apenas a interface MemberRepository.

Se futuramente substituirmos Drizzle por outra tecnologia, não precisaremos alterar as regras de negócio.


# 8. Comunicação entre os arquivos

A comunicação deve respeitar o fluxo de responsabilidades.

Exemplo: cadastro de um membro.

```text
page.tsx
   |
   v
members-page.tsx
   |
   v
member-form.tsx
   |
   v
member.actions.ts
   |
   v
member.schema.ts
   |
   v
create-member.service.ts
   |
   v
member.repository.ts
   |
   v
drizzle-member.repository.ts
   |
   v
Drizzle ORM
   |
   v
PostgreSQL
```

## 8.1. Responsabilidade de cada arquivo no fluxo

| Arquivo | Responsabilidade |
|--|--|
| page.tsx | Disponibiliza a rota | 
| members-page.tsx | Organiza a interface | 
| member-form.tsx | Coleta os dados | 
| member.actions.ts | Recebe a operação no servidor | 
| member.schema.ts | Valida os dados | 
| create-member.service.ts | Executa a regra de negócio |
| member.repository.ts | Define o contrato |
| drizzle-member.repository.ts | Implementa a persistência |
| db.ts | Disponibiliza a conexão com o banco |
| members.schema.ts | Define a tabela no Drizzle |

## 8.2. Exemplo simplificado

Exemplo do fluxo de cadastro de um membro, utilizando Server Actions, Services, Repository Pattern e Drizzle ORM.

### 1. Action

Responsável por receber os dados, validar a entrada, identificar o usuário autenticado e obter o contexto de congregação autorizado.

```ts
"use server";

import { createMemberSchema } from "../schemas/member.schema";
import { createMemberService } from "../services/create-member.service";
import { getCurrentUser } from "@/infrastructure/auth/get-current-user";
import { getCurrentCongregation } from "@/infrastructure/auth/get-current-congregation";

export async function createMemberAction(data: unknown) {
  const validated = createMemberSchema.safeParse(data);

  if (!validated.success) {
    return {
      success: false,
      error: "Dados inválidos",
    };
  }

  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      error: "Não autenticado",
    };
  }

  const congregationId = await getCurrentCongregation(user.id);

  if (!congregationId) {
    return {
      success: false,
      error: "Congregação não encontrada ou sem acesso",
    };
  }

  try {
    const member = await createMemberService({
      ...validated.data,
      congregationId,
    });

    return {
      success: true,
      data: member,
    };
  } catch {
    return {
      success: false,
      error: "Não foi possível cadastrar o membro",
    };
  }
}
```
**Responsabilidades:**

- Validar os dados recebidos.
- Verificar a autenticação.
- Obter a congregação autorizada.
- Executar o Service.
- Retornar o resultado da operação.
- O congregationId não deve ser considerado confiável quando enviado pelo frontend. Ele deve ser - obtido e validado no backend.

### 2. Service

Responsável por executar as regras de negócio e utilizar o contrato do Repository.

Arquivo: ```modules/members/services/create-member.service.ts```

```ts
import type { MemberRepository } from "../repositories/member.repository";
import { memberRepository } from "../repositories";

interface CreateMemberInput {
  name: string;
  email?: string;
  congregationId: string;
}

export async function createMemberService(
  data: CreateMemberInput
) {
  const member = await memberRepository.create(data);

  return member;
}
```

**Responsabilidades:**

- Executar as regras de negócio.
- Coordenar as operações necessárias.
- Utilizar o Repository para persistência.
- Não conhecer detalhes do Drizzle ORM.

### 3. Repository — Contrato

Define as operações que o módulo de membros precisa para trabalhar com a persistência.

Arquivo: ```modules/members/repositories/member.repository.ts```

```ts
import type { Member } from "../types/member.types";

export interface MemberRepository {
  create(data: {
    name: string;
    email?: string;
    congregationId: string;
  }): Promise<Member>;
}
```

**Responsabilidade:** definir o contrato de persistência sem depender de qualquer tecnologia de banco de dados.

### 4. Repository — Implementação

Implementa o contrato utilizando Drizzle ORM e PostgreSQL.

Arquivo: ```infrastructure/database/repositories/drizzle-member.repository.ts```

```ts
import { db } from "../db";
import { members } from "../schema/members.schema";

import type { MemberRepository } from "@/modules/members/repositories/member.repository";

export class DrizzleMemberRepository implements MemberRepository {
  async create(data: {
    name: string;
    email?: string;
    congregationId: string;
  }) {
    const [member] = await db
      .insert(members)
      .values(data)
      .returning();

    return member;
  }
}
```

**Responsabilidades:**

- Implementar o contrato do Repository.
- Executar operações utilizando Drizzle ORM.
- Realizar a comunicação com PostgreSQL.
- Garantir que os registros sejam associados à congregação correta.

### 5. Injeção de dependência

Responsável por fornecer a implementação concreta ao Service. [7.7. Injeção da implementação](#7.7.-Injeção-da-implementação)

Dessa forma, o Service utiliza o contrato MemberRepository, enquanto a implementação concreta utiliza Drizzle ORM.

### 6. Fluxo completo

```text
Frontend
   |
   v
createMemberAction
   |
   ├── Validação (Zod)
   ├── Autenticação
   └── Contexto da congregação
   |
   v
createMemberService
   |
   v
MemberRepository (Contrato)
   |
   v
DrizzleMemberRepository (Implementação)
   |
   v
Drizzle ORM
   |
   v
PostgreSQL
```

**Regra arquitetural:** os Services não devem conhecer o Drizzle ORM. Toda operação de persistência deve acontecer por meio dos contratos dos Repositories, cujas implementações concretas ficam na camada de infraestrutura.

Os exemplos são simplificados. Em produção, também devem ser implementados tratamento de erros, autorização, regras de duplicidade e controle adequado dos retornos.

## 8.3. Injeção de dependências e composição de dependências (Composition Root)

Para manter o princípio da Inversão de Dependência (DIP), a composição das dependências da aplicação deverá acontecer em uma camada específica, localizada em: ```src/infrastructure/container/```

Essa camada será responsável por conectar os contratos definidos nos módulos às suas respectivas implementações concretas na infraestrutura.

### 8.3.1. Objetivo

Os módulos de negócio não devem conhecer ou importar implementações concretas da infraestrutura.

Os Services devem depender exclusivamente dos contratos (interfaces) definidos dentro dos próprios módulos.

A camada container será responsável por realizar essa associação.

Dessa forma:

- Modules definem os contratos.
- Infrastructure implementa os contratos.
- Container conecta contratos e implementações.
- Services recebem suas dependências por injeção.

### 8.3.2. Estrutura de pastas

```text
src/
│
├── modules/
│   └── members/
│       ├── components/
│       ├── schemas/
│       ├── services/
│       │   └── create-member.service.ts
│       │
│       ├── repositories/
│       │   └── member.repository.ts
│       │
│       ├── actions/
│       ├── types/
│       └── index.ts
│
└── infrastructure/
    │
    ├── container/
    │   ├── members.container.ts
    │   └── index.ts
    │
    └── database/
        ├── db.ts
        ├── schema/
        └── repositories/
            └── drizzle-member.repository.ts
```

### 8.3.3. Contrato do Repository

O contrato continua sendo definido dentro do módulo de negócio.

Arquivo: ```modules/members/repositories/member.repository.ts```

```ts
import type { Member } from "../types/member.types";

export interface MemberRepository {
  create(data: {
    name: string;
    email?: string;
    congregationId: string;
  }): Promise<Member>;
}
```

O módulo define o que precisa, sem conhecer como a operação será executada.

### 8.3.4. Implementação do Repository

A infraestrutura implementa o contrato utilizando Drizzle ORM.

Arquivo: ```infrastructure/database/repositories/drizzle-member.repository.ts```

```ts
import { db } from "../db";
import { members } from "../schema/members.schema";

import type { MemberRepository } from "@/modules/members/repositories/member.repository";

export class DrizzleMemberRepository implements MemberRepository {
  async create(data: {
    name: string;
    email?: string;
    congregationId: string;
  }) {
    const [member] = await db
      .insert(members)
      .values(data)
      .returning();

    return member;
  }
}
```

A implementação concreta conhece o Drizzle ORM, mas o módulo de negócio não.

### 8.3.5. Service recebendo a dependência

O Service recebe o Repository pelo construtor.

Arquivo: ```modules/members/services/create-member.service.ts```

```ts
import type { MemberRepository } from "../repositories/member.repository";

interface CreateMemberInput {
  name: string;
  email?: string;
  congregationId: string;
}

export class CreateMemberService {
  constructor(
    private readonly memberRepository: MemberRepository
  ) {}

  async execute(data: CreateMemberInput) {
    return this.memberRepository.create(data);
  }
}
```

O Service não instancia o Repository e não conhece sua implementação concreta.

### 8.3.6. Composition Root — Container

O Container é responsável por realizar a composição das dependências.

Arquivo: ```infrastructure/container/members.container.ts```

```ts
import { CreateMemberService } from "@/modules/members/services/create-member.service";

import { DrizzleMemberRepository } from "@/infrastructure/database/repositories/drizzle-member.repository";

const memberRepository = new DrizzleMemberRepository();

export const createMemberService = new CreateMemberService(
  memberRepository
);
```

Esse arquivo conecta a implementação DrizzleMemberRepository ao contrato esperado pelo CreateMemberService.

O Container é o único responsável por conhecer simultaneamente os módulos e suas implementações concretas.

### 8.3.7. Utilização na Action

A Server Action utiliza o Service já configurado pelo Container.

Arquivo: ```modules/members/actions/member.actions.ts```

```ts
"use server";

import { createMemberService } from "@/infrastructure/container/members.container";

import { createMemberSchema } from "../schemas/member.schema";

export async function createMemberAction(data: unknown) {
  const validated = createMemberSchema.safeParse(data);

  if (!validated.success) {
    return {
      success: false,
      error: "Dados inválidos",
    };
  }

  // Autenticação, autorização e obtenção
  // do congregationId devem ocorrer aqui.

  const member = await createMemberService.execute({
    ...validated.data,
    congregationId: "congregation-id-validado",
  });

  return {
    success: true,
    data: member,
  };
}
```

O identificador acima é apenas ilustrativo. Na implementação real, deverá ser obtido do contexto autenticado e autorizado no servidor.

### 8.3.8. Fluxo de dependências

```text
          MODULES
             |
             v
     Repository Contract
             ^
             |
       INFRASTRUCTURE
             |
     Repository Implementation
             |
             v
          DRIZZLE

             CONTAINER
                |
       +--------+--------+
       |                 |
       v                 v
    Service          Repository
       |                 |
       +--------+--------+
                |
                v
        Dependência injetada
```

Fluxo de execução:

```text
Frontend
   |
   v
Server Action
   |
   v
Container
   |
   v
CreateMemberService
   |
   v
MemberRepository (Contrato)
   |
   v
DrizzleMemberRepository
   |
   v
Drizzle ORM
   |
   v
PostgreSQL
```

### 8.3.9. Regras arquiteturais

- Os módulos devem definir seus próprios contratos.
- Os Services não devem instanciar suas dependências.
- Os Services não devem importar implementações da infraestrutura.
- A infraestrutura deve implementar os contratos definidos pelos módulos.
- A composição das dependências deve acontecer em infrastructure/container/.
- As Actions podem utilizar os Services disponibilizados pelo Container.
- O Container não deve conter regras de negócio.
- O Container não deve executar operações de persistência diretamente.
- As implementações concretas devem permanecer na infraestrutura.
- O Container deve respeitar as particularidades do ambiente de execução do Next.js.

**Princípio fundamental:** os módulos definem aquilo de que precisam, a infraestrutura fornece as implementações e o Container conecta essas dependências. Dessa forma, as regras de negócio permanecem desacopladas dos detalhes técnicos de implementação.

**Observação técnica:** no Next.js, mantenha o Container exclusivamente no servidor, sem importá-lo em Client Components. Também evite instanciar dependências com estado mutável compartilhado entre requisições. Para serviços stateless, a composição pode ser reutilizada com segurança.

# 9. Comunicação entre módulos

Os módulos devem ser independentes.

Um módulo não deve acessar diretamente arquivos internos de outro módulo.

Exemplo de comunicação:

```text
members/
    |
    | API pública
    v
congregations/
```

Considere que o cadastro de um membro precisa estar associado a uma congregação.

O módulo de membros pode utilizar funcionalidades públicas do módulo de congregações, sem importar diretamente seus Repositories ou Services internos.

Exemplo:

```ts
// modules/congregations/index.ts

export { getCongregationById } from "./services/get-congregation-by-id.service";
```

Consumo:

```ts
// modules/members/services/create-member.service.ts

import { getCongregationById } from "@/modules/congregations";

// O Service pode consultar a congregação pela API pública
// e validar se ela existe antes de cadastrar o membro.
```

A comunicação deve acontecer por contratos bem definidos.

**Regra:** nunca importar diretamente arquivos internos de outro módulo.

# 10. Direção das dependências

A direção esperada das dependências é:

```text
APP
 |
 v
MODULES
 |
 +------> SHARED
 |
 +------> INFRASTRUCTURE

INFRASTRUCTURE
 |
 v
DRIZZLE / DATABASE / EXTERNAL SERVICES
```

**Observação:** essa é uma visão simplificada das dependências. Os módulos podem depender de contratos de infraestrutura, enquanto as implementações concretas ficam na camada Infrastructure.

Regras:

- App conhece os módulos.
- Modules utilizam Shared.
- Modules acessam infraestrutura por contratos ou implementações controladas.
- Infrastructure não deve depender de componentes React.
- Shared não deve depender de módulos de negócio.
- Um módulo não deve acessar diretamente os detalhes internos de outro módulo.

# 11. Organização dos principais módulos

## Users

Responsável pelos usuários que acessam o sistema.

- Cadastro de usuários.
- Autenticação.
- Perfis.
- Permissões.
- Controle de acesso.

## Members

Responsável pelo cadastro e gerenciamento dos membros.

- Cadastro.
- Atualização.
- Histórico.
- Situação do membro.
- Associação com congregações.

## Congregations

Responsável pelas igrejas pertencentes ao grupo.

- Cadastro de congregações.
- Endereços.
- Dados institucionais.
- Situação da congregação.
- Relacionamento com membros e ministérios.

## Ministries

Responsável pelos ministérios e departamentos.

- Cadastro.
- Lideranças.
- Participantes.
- Associação com congregações.

## Events

Responsável pelos eventos e programações.

Cultos.
Eventos especiais.
Agenda.
Inscrições.

## Cells

Responsável pelas células e grupos pequenos.

- Cadastro de células.
- Líderes.
- Participantes.
- Localização.
- Encontros.

## Finance

Responsável pela gestão financeira.

- Receitas.
- Despesas.
- Categorias.
- Relatórios.

## Attendance

Responsável pelo controle de presença.

- Registro de presença.
- Participação em eventos.
- Relatórios.

## Pastoral

Responsável pelo acompanhamento pastoral.

- Acompanhamentos.
- Visitas.
- Solicitações de atendimento.
- Histórico pastoral.

# 12. Convenções de nomenclatura

| Elemento | Convenção | Exemplo |
|--|--|--|
| Pastas | kebab-case | congregations |
| Arquivos | kebab-case | create-member.service.ts |
| Componentes | PascalCase | MemberForm |
| Funções | camelCase | createMember |
| Tipos | PascalCase | Member |
| Interfaces | PascalCase | MemberRepository |
| Constantes | UPPER_SNAKE_CASE | MAX_MEMBERS |
| Modelos de banco | PascalCase | Congregation |
| Entidades | Singular | Member |

# 13. Testes

Os testes devem acompanhar a responsabilidade de cada camada.

- **Unitários:** testar Services e regras de negócio.
- **Integração:** testar Repositories e interações com banco de dados.
- **E2E:** testar fluxos completos da aplicação.

Estrutura sugerida:

```text
tests/
├── unit/
│   ├── members/
│   └── congregations/
│
├── integration/
│   ├── members/
│   └── congregations/
│
└── e2e/
    ├── members/
    └── authentication/
```

# 14. Regras obrigatórias de desenvolvimento

Todos os desenvolvedores devem seguir estas regras:

1. Não implementar regras de negócio diretamente em páginas ou componentes.
1. Não realizar consultas Drizzle diretamente em componentes ou páginas.
1. Toda operação de negócio deve possuir um Service quando envolver regras ou orquestração.
1. Toda operação de persistência deve passar por um Repository.
1. Toda entrada externa deve ser validada com Zod.
1. Toda operação protegida deve verificar autenticação e autorização no servidor.
1. Não importar arquivos internos de outros módulos.
1. Utilizar o index.ts para expor a API pública de cada módulo.
1. Manter componentes genéricos em shared.
1. Manter integrações externas em infrastructure.
1. Utilizar nomes de arquivos em kebab-case.
1. Utilizar nomes de componentes e classes em PascalCase.
1. Utilizar nomes de funções e variáveis em camelCase.
1. Não criar abstrações desnecessárias.
1. Respeitar as convenções do Next.js para Server Components e Client Components.
1. Garantir o isolamento dos dados por congregationId.
1. Nunca confiar exclusivamente nos identificadores recebidos pelo frontend.
1. Não expor credenciais ou operações de banco de dados ao cliente.

# 15. Considerações finais

A arquitetura adotada é um Monólito Modular.

Apesar de frontend e backend estarem dentro da mesma aplicação Next.js, as responsabilidades devem permanecer separadas.

Cada módulo deve possuir autonomia sobre seu domínio, expondo somente as funcionalidades necessárias para os demais módulos.

O sistema utilizará apenas Congregation como entidade organizacional, simplificando a modelagem e o gerenciamento das igrejas.

O isolamento será realizado por congregação, enquanto o controle de acesso será realizado por meio de RBAC e relacionamentos entre usuários e congregações.

A persistência será abstraída pelo Repository Pattern, utilizando Drizzle ORM como implementação concreta.

A prioridade é manter o projeto:

- Simples de entender.
- Fácil de manter.
- Seguro.
- Organizado.
- Preparado para evoluir.

**PRINCÍPIO FUNDAMENTAL: cada módulo é responsável pelo seu próprio domínio, e a comunicação entre módulos deve acontecer por meio de contratos públicos bem definidos.**