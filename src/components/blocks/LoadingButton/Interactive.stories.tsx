import * as React from "react"
import { Upload, Check, RotateCcw } from "lucide-react"

import { LoadingButton } from "../LoadingButton"
import { Button } from "../../shadcn/Button"

export default {
  title: "Componentes nativos/Button/Loading & Progress/Interactive",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# Interactive — Simulação Real

Esta variação é **totalmente interativa**: simula um upload real com progressão 
de 0% a 100% em ~3 segundos. Use o botão "Iniciar upload" para ver em ação.

## Características

- **Estado real** gerenciado com \`useState\`
- **Progresso animado** que preenche a barra progressivamente
- **Estado final** muda para "Concluído" com ícone de check
- **Botão de reset** para repetir a simulação
- **Acessível** com \`aria-live\` automático

## Quando usar este padrão

- Demonstrar o componente em uma documentação viva
- Testes de integração visual
- Protótipos de UX

## Código

\`\`\`tsx
const [isUploading, setIsUploading] = React.useState(false)
const [progress, setProgress] = React.useState(0)
const [done, setDone] = React.useState(false)

const handleUpload = () => {
  setIsUploading(true)
  setDone(false)
  setProgress(0)
  
  const interval = setInterval(() => {
    setProgress(p => {
      if (p >= 100) {
        clearInterval(interval)
        setIsUploading(false)
        setDone(true)
        return 100
      }
      return p + 5
    })
  }, 150)
}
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
        return p + 5
      })
    }, 150)
  }

  const reset = () => {
    setIsUploading(false)
    setDone(false)
    setProgress(0)
  }

  return (
    <div className="w-[400px] space-y-4">
      <LoadingButton
        isLoading={isUploading}
        progress={progress}
        showProgressLabel
        variant={done ? "success" : "default"}
        onClick={handleUpload}
        disabled={isUploading}
        className="w-full"
      >
        {done ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            Upload concluído!
          </>
        ) : isUploading ? (
          <>
            <Upload className="mr-2 h-4 w-4" />
            Enviando arquivo...
          </>
        ) : (
          <>
            <Upload className="mr-2 h-4 w-4" />
            Iniciar upload
          </>
        )}
      </LoadingButton>

      {done && (
        <Button variant="outline" onClick={reset} className="w-full">
          <RotateCcw className="mr-2 h-4 w-4" />
          Resetar simulação
        </Button>
      )}
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "Simulação interativa — clique em 'Iniciar upload' para ver a barra preenchendo.",
    },
  },
}
