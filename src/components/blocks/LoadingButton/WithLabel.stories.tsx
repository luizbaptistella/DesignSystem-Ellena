import * as React from "react"
import { Download } from "lucide-react"

import { LoadingButton } from "../LoadingButton"

export default {
  title: "Componentes nativos/Button/Loading & Progress/WithLabel",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# With Label — Com Percentual Visível

Esta variação adiciona um **label de percentual** ao lado da barra de progresso,
mostrando o valor numérico (ex: "45%").

## Características

- **\`showProgressLabel={true}\`** ativa o label
- Acessível com \`aria-live="polite"\` (screen readers anunciam mudanças)
- Visual com **fonte mono tabular** para evitar que o texto "pule" ao mudar

## Quando usar

- Uploads de arquivos grandes
- Downloads que precisam de feedback numérico
- Operações onde o usuário quer saber quanto tempo falta

## Código

\`\`\`tsx
<LoadingButton isLoading progress={45} showProgressLabel>
  <Download className="mr-2 h-4 w-4" />
  Baixando dados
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
      <LoadingButton isLoading progress={12} showProgressLabel className="w-full">
        Iniciando upload...
      </LoadingButton>
      <LoadingButton isLoading progress={48} showProgressLabel className="w-full">
        <Download className="mr-2 h-4 w-4" />
        Baixando dados
      </LoadingButton>
      <LoadingButton isLoading progress={82} showProgressLabel className="w-full">
        Quase terminando...
      </LoadingButton>
      <LoadingButton isLoading progress={100} showProgressLabel variant="success" className="w-full">
        Concluído!
      </LoadingButton>
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "LoadingButton com label de progresso visível em diferentes estados.",
    },
  },
}
