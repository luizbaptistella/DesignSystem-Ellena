import * as React from "react"
import { Camera, Upload, ChevronRight } from "lucide-react"

import { ExpandableRadioItem, ExpandableRadioGroup } from "../ExpandableRadioItem"
import { Button } from "../../shadcn/Button"

export default {
  title: "Blocks/ExpandableRadioItem/IdentityValidation",
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
# Validação de Identidade

Este caso de uso demonstra como o \`ExpandableRadioItem\` pode ser usado em fluxos de 
**verificação de identidade**, onde cada documento selecionado expande opções de captura.

## Características desta variação

- **5 documentos** disponíveis (CNH, CIN, RNE, Passaporte, RG)
- **Badges indicativas** para informar velocidade de aprovação
- **Conteúdo expandido** com botões de captura (câmera e upload)
- **Estado padrão** pré-selecionado (\`defaultValue="rg"\`)

## Código

\`\`\`tsx
<ExpandableRadioGroup defaultValue="rg">
  <ExpandableRadioItem value="cnh" label="CNH" badge={<GreenBadge />}>
    <DocumentActions />
  </ExpandableRadioItem>
  {/* ... outros itens */}
</ExpandableRadioGroup>
\`\`\`

## Quando usar este padrão

- KYC (Know Your Customer) em fintechs
- Cadastros em geral que exigem documento
- Onboarding de usuários
- Renovação de cadastros
        `,
      },
    },
  },
}

const GreenBadge = () => (
  <span className="px-2 py-0.5 text-xs font-medium rounded-md whitespace-nowrap bg-green-100 text-green-800">
    Aprovação mais rápida
  </span>
)

const AmberBadge = () => (
  <span className="px-2 py-0.5 text-xs font-medium rounded-md whitespace-nowrap bg-amber-100 text-amber-900">
    Aprovação pode demorar mais
  </span>
)

function DocumentActions() {
  return (
    <div className="flex flex-col gap-3 mt-4">
      <button className="flex items-center justify-between w-full p-4 rounded-xl border border-border/60 bg-card hover:bg-muted/50 transition-colors">
        <div className="flex items-center gap-3 text-primary">
          <Camera className="w-5 h-5" />
          <span className="font-medium text-sm">Tirar foto do documento</span>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </button>
      
      <button className="flex items-center justify-between w-full p-4 rounded-xl border border-border/60 bg-card hover:bg-muted/50 transition-colors">
        <div className="flex items-center gap-3 text-primary">
          <Upload className="w-5 h-5" />
          <span className="font-medium text-sm">Fazer upload do documento</span>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
      </button>
    </div>
  )
}

export const Default = () => {
  return (
    <div className="w-[400px] border rounded-xl overflow-hidden shadow-sm">
      <ExpandableRadioGroup defaultValue="rg">
        <ExpandableRadioItem value="cnh" label="CNH" badge={<GreenBadge />}>
          <DocumentActions />
        </ExpandableRadioItem>

        <ExpandableRadioItem value="cin" label="CIN">
          <DocumentActions />
        </ExpandableRadioItem>

        <ExpandableRadioItem value="rne" label="RNE">
          <DocumentActions />
        </ExpandableRadioItem>

        <ExpandableRadioItem value="passaporte" label="Passaporte">
          <DocumentActions />
        </ExpandableRadioItem>

        <ExpandableRadioItem value="rg" label="RG" badge={<AmberBadge />}>
          <DocumentActions />
        </ExpandableRadioItem>
      </ExpandableRadioGroup>
    </div>
  )
}

Default.storyName = "Visualização"
Default.parameters = {
  docs: {
    description: {
      story: "Lista de documentos com badges indicativas e ações de captura quando expandido.",
    },
  },
}
