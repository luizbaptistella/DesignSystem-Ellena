import * as React from "react"
import { Loader2 } from "lucide-react"

import { LoadingButton } from "../LoadingButton"

export default {
  title: "Componentes nativos/Button/Loading & Progress/Indeterminate",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# Indeterminate — Sem Progresso Definido

Esta variação mostra o estado **indeterminado** — quando não sabemos quanto tempo 
vai demorar, mas precisamos indicar que algo está acontecendo.

## Características

- **Sem prop \`progress\`** → entra em modo indeterminado
- **Animação contínua** com gradiente que passa pela barra
- Visualmente comunica "está processando, aguarde"

## Quando usar

- Chamadas de API sem feedback de progresso
- Operações de processamento em background
- Estados intermediários (validando, conectando...)

## Código

\`\`\`tsx
<LoadingButton isLoading>
  Processando...
</LoadingButton>
\`\`\`
        `,
      },
    },
  },
}

export const Visualizacao = () => {
  return (
    <div className="w-[400px] space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium">Default variant</p>
        <LoadingButton isLoading className="w-full">
          Processando...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Outline variant</p>
        <LoadingButton isLoading variant="outline" className="w-full">
          Validando dados
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Destructive variant</p>
        <LoadingButton isLoading variant="destructive" className="w-full">
          <Loader2 className="mr-2 h-4 w-4" />
          Excluindo conta...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Success variant</p>
        <LoadingButton isLoading variant="success" className="w-full">
          Salvando alterações
        </LoadingButton>
      </div>
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "Estados indeterminados com diferentes variantes de cor.",
    },
  },
}
