import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"

import { LoadingButton } from "./LoadingButton"

const meta = {
  title: "Componentes nativos/Button/Loading & Progress/Overview",
  component: LoadingButton,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# LoadingButton

Variação do **Button** com indicador de carregamento em formato de **Progress Bar**.
Perfeito para ações que levam tempo (uploads, downloads, processamento) onde é 
importante dar feedback visual do progresso ao usuário.

## Características

- **Barra de progresso** que aparece no canto inferior do botão
- **Dois modos**: progresso real (\`progress={n}\`) ou indeterminado (animação)
- **Label de percentual** opcional (\`showProgressLabel\`)
- **Spinner tradicional** como fallback (\`loadingIndicator="spinner"\`)
- **Acessível** com \`aria-busy\` automático
- **Hover/Scale preservado** do Button original

## Variações disponíveis

| Variação | Caminho | Descrição |
|----------|---------|-----------|
| Default | [\`/Default\`](?path=/story/blocks-loadingbutton-default--visualizacao) | Barra de progresso inferior |
| Fill | [\`/Fill\`](?path=/story/blocks-loadingbutton-fill--visualizacao) | Progresso preenchendo o fundo |
| AutoUnlock | [\`/AutoUnlock\`](?path=/story/blocks-loadingbutton-autounlock--visualizacao) | Cooldown por tempo (novo) |
| Indeterminate | [\`/Indeterminate\`](?path=/story/blocks-loadingbutton-indeterminate--visualizacao) | Loading sem progresso definido |
| WithLabel | [\`/WithLabel\`](?path=/story/blocks-loadingbutton-withlabel--visualizacao) | Com label de percentual |
| Interactive | [\`/Interactive\`](?path=/story/blocks-loadingbutton-interactive--visualizacao) | Simulação real de upload |
| Spinner | [\`/Spinner\`](?path=/story/blocks-loadingbutton-spinner--visualizacao) | Comparação com spinner |

## Props

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| \`isLoading\` | \`boolean\` | \`false\` | Ativa o estado de loading |
| \`progress\` | \`number\` | \`undefined\` | Progresso real (0-100). Sem valor = indeterminado |
| \`showProgressLabel\` | \`boolean\` | \`false\` | Mostra percentual ao lado da barra |
| \`loadingIndicator\` | \`"progress" \\| "fill" \\| "spinner"\` | \`"progress"\` | Tipo de indicador |
| \`variant\` | \`"default" \\| "destructive" \\| "success" \\| "outline" \\| "secondary" \\| "ghost"\` | \`"default"\` | Variante visual |
| \`size\` | \`"sm" \\| "default" \\| "lg"\` | \`"default"\` | Tamanho do botão |
| \`asChild\` | \`boolean\` | \`false\` | Renderiza como filho (para Links) |

## Como usar

\`\`\`tsx
import { LoadingButton } from "ds-onebox";

<LoadingButton isLoading progress={45}>
  Fazendo upload...
</LoadingButton>
\`\`\`
        `,
      },
    },
  },
} satisfies Meta<typeof LoadingButton>

export default meta
type Story = StoryObj<typeof meta>

export const Documentation: Story = {
  render: () => (
    <div className="w-[600px] p-6 bg-slate-50 border rounded-xl">
      <h2 className="text-2xl font-bold mb-2">📚 Documentação do Componente</h2>
      <p className="text-muted-foreground mb-4">
        Variação do Button com indicador de carregamento em formato de Progress Bar.
      </p>
      <ul className="space-y-2 list-disc list-inside text-sm">
        <li><strong>Default</strong> — Barra de progresso inferior</li>
        <li><strong>Fill</strong> — Progresso preenchendo o fundo</li>
        <li><strong>AutoUnlock</strong> — Botão que destrava após um tempo configurável (novo)</li>
        <li><strong>Indeterminate</strong> — Loading sem progresso definido (animação contínua)</li>
        <li><strong>WithLabel</strong> — Com label de percentual</li>
        <li><strong>Interactive</strong> — Simulação real de upload (com botão de play)</li>
        <li><strong>Spinner</strong> — Comparação com spinner tradicional</li>
      </ul>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: "Página de visão geral e índice de variações.",
      },
    },
  },
}
