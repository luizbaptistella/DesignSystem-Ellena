import * as React from "react"
import { ArrowRight, FileText, RotateCcw } from "lucide-react"

import { AutoUnlockButton } from "../LoadingButton"
import { Button } from "../../shadcn/Button"

export default {
  title: "Componentes nativos/Button/Auto Unlock",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# AutoUnlockButton — Cooldown & Delays

Uma variação especializada que encapsula a lógica de **cooldown/timer**.
O botão inicia bloqueado, carrega por um tempo determinado (\`durationMs\`), e depois 
se destrava sozinho permitindo o clique.

## Características

- **\`durationMs={number}\`**: Define o tempo de espera em milissegundos.
- **\`onUnlock\`**: Callback disparado quando o tempo acaba.
- Progressão suave a 60fps usando \`useEffect\`.
- Usa a variação \`fill\` por padrão para alto impacto visual.

## Quando usar

- "Aguarde X segundos para aceitar os termos de uso"
- "Reenviar e-mail em 30s"
- Delays anti-spam ou para garantir que o usuário preste atenção

## Código

\`\`\`tsx
import { AutoUnlockButton } from "ds-onebox";

<AutoUnlockButton durationMs={5000} onClick={() => alert("Aceitou!")}>
  Li e aceito os termos
</AutoUnlockButton>
\`\`\`
        `,
      },
    },
  },
}

export const Visualizacao = () => {
  const [key, setKey] = React.useState(0)
  const [unlocked, setUnlocked] = React.useState(false)

  const reset = () => {
    setUnlocked(false)
    setKey((k) => k + 1)
  }

  return (
    <div className="w-[400px] space-y-8">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Termos de Uso (3 segundos)
        </h3>
        
        <div className="p-4 border rounded-md bg-muted/30 text-sm text-muted-foreground mb-4 h-32 overflow-y-auto">
          <p>
            Por favor, leia nossos termos de serviço com atenção antes de continuar.
            Você precisará aguardar 3 segundos para garantir que teve tempo de ler
            este documento importante.
          </p>
          <br />
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod
            tempor incididunt ut labore et dolore magna aliqua.
          </p>
        </div>

        {/* O key={key} força a recriação do componente para reiniciar o timer */}
        <AutoUnlockButton 
          key={key}
          durationMs={3000} 
          className="w-full"
          onUnlock={() => setUnlocked(true)}
          onClick={() => alert("Você concordou com os termos!")}
        >
          <FileText className="mr-2 h-4 w-4" />
          Li e aceito os termos
        </AutoUnlockButton>

        {unlocked && (
          <div className="pt-4 border-t mt-4 flex justify-center">
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reiniciar exemplo
            </Button>
          </div>
        )}
      </div>
      
      <div className="space-y-4 pt-4 border-t">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Cooldown rápido (1.5 segundos)
        </h3>
        
        <AutoUnlockButton 
          key={"fast-" + key}
          durationMs={1500} 
          variant="secondary"
          className="w-full"
        >
          Continuar para o Checkout <ArrowRight className="ml-2 h-4 w-4" />
        </AutoUnlockButton>
      </div>
    </div>
  )
}

Visualizacao.storyName = "Visualização"
Visualizacao.parameters = {
  docs: {
    description: {
      story: "Exemplos interativos mostrando o AutoUnlockButton com diferentes durações.",
    },
  },
}
