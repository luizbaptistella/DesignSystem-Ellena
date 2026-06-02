import * as React from "react"
import { Loader2 } from "lucide-react"

import { LoadingButton } from "../LoadingButton"

export default {
  title: "Componentes nativos/Button/Loading & Progress/Spinner",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# Spinner — Comparação com Indicador Tradicional

Esta variação mostra o comportamento **clássico** com spinner girando, usando 
\`loadingIndicator="spinner"\`. Útil para comparação ou quando a barra de progresso 
não é apropriada.

## Características

- **\`loadingIndicator="spinner"\`** usa o ícone \`Loader2\` girando
- Comportamento idêntico ao \`Button isLoading\` original
- Não exibe barra de progresso

## Quando usar

- Operações muito rápidas (< 1 segundo)
- Quando não há como medir o progresso
- Em botões de ação secundária que não precisam de tanto destaque

## Código

\`\`\`tsx
<LoadingButton isLoading loadingIndicator="spinner">
  Salvando...
</LoadingButton>
\`\`\`

## Progress vs Spinner

| Aspecto | Progress | Spinner |
|---------|----------|---------|
| Indica duração | ✅ Sim | ❌ Não |
| Comunica progresso | ✅ Sim | ❌ Não |
| Mais discreto | ❌ Ocupa espaço | ✅ Minimalista |
| Padrão da web | ⚠️ Material Design | ✅ Web clássica |
        `,
      },
    },
  },
}

export const Visualizacao = () => {
  return (
    <div className="w-[400px] space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium">Default (Progress Bar)</p>
        <LoadingButton isLoading className="w-full">
          Processando...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Com Spinner</p>
        <LoadingButton isLoading loadingIndicator="spinner" className="w-full">
          Processando...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Destructive (Progress)</p>
        <LoadingButton isLoading variant="destructive" className="w-full">
          Excluindo conta...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Destructive (Spinner)</p>
        <LoadingButton isLoading variant="destructive" loadingIndicator="spinner" className="w-full">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Excluindo conta...
        </LoadingButton>
      </div>
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "Comparação lado a lado entre Progress Bar e Spinner.",
    },
  },
}
