import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

/**
 * Les frontières d'architecture du CLAUDE.md, rendues mécaniques.
 * `app/` → `lib/db/` → `lib/domain/`, jamais l'inverse, et un seul point
 * d'entrée par service externe.
 */
const anthropic = {
  group: ["@anthropic-ai/sdk", "@anthropic-ai/sdk/**"],
  message: "Le SDK Anthropic ne s'importe que dans lib/ai/client.ts.",
};

const prismaClient = {
  group: [
    "@prisma/client",
    "@prisma/adapter-*",
    "pg",
    "@/lib/db/generated",
    "@/lib/db/generated/**",
  ],
  message: "Le client Prisma ne s'importe que dans lib/db/.",
};

const resend = {
  group: ["resend"],
  message: "Resend ne s'importe que dans lib/email/.",
};

const lienDeNext = {
  group: ["next/link"],
  importNames: ["default"],
  message: "Un lien passe par components/coquille/lien.tsx, qui montre l'attente d'une page lente.",
};

const nextRuntime = {
  group: ["next", "next/**", "server-only", "react", "react-dom"],
  message: "lib/domain/ est du TypeScript pur : ni Next, ni React, ni accès données.",
};

const restrict = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
});

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      ...restrict(anthropic, prismaClient, resend, lienDeNext),
      "@typescript-eslint/no-explicit-any": "error",
      // Écarter une clé par déstructuration est une façon lisible de la retirer.
      "@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "no-console": ["error", { allow: ["warn", "error", "info"] }],
    },
  },
  {
    // `client.ts` reste le point d'entrée (`callAI`) ; le fournisseur Anthropic
    // est le détail d'implémentation qui parle au SDK.
    files: ["lib/ai/client.ts", "lib/ai/fournisseurs/anthropic.ts"],
    rules: restrict(prismaClient, resend),
  },
  {
    // La simulation ouvre son propre client, sur sa base locale.
    files: ["lib/db/**", "scripts/simulation/connexion.ts"],
    rules: restrict(anthropic, resend),
  },
  {
    files: ["components/coquille/lien.tsx"],
    rules: restrict(anthropic, prismaClient, resend),
  },
  {
    files: ["lib/email/**"],
    rules: restrict(anthropic, prismaClient),
  },
  {
    files: ["lib/domain/**"],
    rules: restrict(anthropic, prismaClient, resend, nextRuntime),
  },
  {
    files: ["prisma/seed.ts", "scripts/**"],
    rules: { "no-console": "off" },
  },
  prettier,
  {
    // Ancrés sur `**/` et non sur la racine : un artefact de build hors de la
    // racine noierait le rapport sous du code généré.
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/out/**",
      "**/build/**",
      "**/next-env.d.ts",
      "**/lib/db/generated/**",
      // L'outillage des skills installés : pas le code du projet, pas ses règles.
      "**/.claude/**",
    ],
  },
];

export default eslintConfig;
