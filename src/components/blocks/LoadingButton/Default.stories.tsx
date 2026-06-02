import * as React from "react"
import { Upload } from "lucide-react"

import { LoadingButton } from "../LoadingButton"

export default {
  title: "Componentes nativos/Button/Loading & Progress/Default",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# Default — Progresso Real

Esta variação mostra o \`LoadingButton\` com **progresso real** (valor fixo de 65%).

## Características

- **\`isLoading={true}\`** ativa o estado de loading
- **\`progress={65}\`** define o valor real (de 0 a 100)
- A barra preenche até 65% da largura do botão
- Label "Enviando arquivo..." permanece visível

## Quando usar

Quando você tem acesso ao valor real do progresso (ex: \`XMLHttpRequest.upload.onprogress\`).

## Código

\`\`\`tsx
<LoadingButton isLoading progress={65}>
  <Upload className="mr-2 h-4 w-4" />
  Enviando arquivo...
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
        <p className="text-sm font-medium">25%</p>
        <LoadingButton isLoading progress={25} className="w-full">
          Enviando arquivo...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">65%</p>
        <LoadingButton isLoading progress={65} className="w-full">
          <Upload className="mr-2 h-4 w-4" />
          Enviando arquivo...
        </LoadingButton>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">90%</p>
        <LoadingButton isLoading progress={90} className="w-full">
          <Upload className="mr-2 h-4 w-4" />
          Quase terminando...
        </LoadingButton>
      </div>
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "Demonstração estática com 3 valores de progresso diferentes.",
    },
  },
}
