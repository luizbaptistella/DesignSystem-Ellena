import * as React from "react"
import { ArrowRight, Check } from "lucide-react"

import { LoadingButton } from "../LoadingButton"
import { Button } from "../../shadcn/Button"

export default {
  title: "Componentes nativos/Button/Loading & Progress/Fill",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# Fill — Preenchimento Completo

Esta variação usa \`loadingIndicator="fill"\` para transformar todo o fundo do botão
em uma barra de progresso, exatamente como no design enviado. O botão ganha um fundo
cinza e o preenchimento azul (\`primary\`) avança da esquerda para a direita.

## Características

- O texto e ícones ficam acima do progresso (\`z-index\`)
- O botão se torna cinza quando entra em estado de carregamento
- O texto automaticamente fica branco para garantir contraste
- Pode ser usado com valor real (\`progress={n}\`) ou indeterminado

## Código

\`\`\`tsx
<LoadingButton isLoading loadingIndicator="fill" progress={45}>
  Continuar <ArrowRight className="ml-2 h-4 w-4" />
</LoadingButton>
\`\`\`
        `,
      },
    },
  },
}

export const Visualizacao = () => {
  const [isUploading, setIsUploading] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const [done, setDone] = React.useState(false)

  const handleUpload = () => {
    setIsUploading(true)
    setDone(false)
    setProgress(0)

    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval)
          setIsUploading(false)
          setDone(true)
          return 100
        }
        return p + 2
      })
    }, 50)
  }

  return (
    <div className="w-[400px] space-y-8">
      {/* Demonstração Estática */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Estados Estáticos
        </h3>
        
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Estado inicial (Não carregando)</p>
          <LoadingButton className="w-full">
            Continuar <ArrowRight className="ml-2 h-4 w-4" />
          </LoadingButton>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Carregando (20%)</p>
          <LoadingButton isLoading loadingIndicator="fill" progress={20} className="w-full">
            Continuar <ArrowRight className="ml-2 h-4 w-4" />
          </LoadingButton>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Carregando (100%)</p>
          <LoadingButton isLoading loadingIndicator="fill" progress={100} className="w-full">
            Continuar <ArrowRight className="ml-2 h-4 w-4" />
          </LoadingButton>
        </div>
      </div>

      {/* Demonstração Interativa */}
      <div className="space-y-4 pt-4 border-t">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Interativo
        </h3>
        
        <LoadingButton
          isLoading={isUploading}
          loadingIndicator="fill"
          progress={progress}
          variant={done ? "success" : "default"}
          onClick={handleUpload}
          className="w-full"
        >
          {done ? (
            <>
              Concluído <Check className="ml-2 h-4 w-4" />
            </>
          ) : (
            <>
              Continuar <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </LoadingButton>
        
        <p className="text-xs text-center text-muted-foreground">
          Clique no botão acima para simular a animação real.
        </p>
      </div>
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "Demonstração da variação Fill com estados estáticos e simulação interativa.",
    },
  },
}
