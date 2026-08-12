/**
 * Tela de Wizard — composição canônica.
 *
 * Regra de composição:
 *  - Dialog como wrapper (modal de criação)
 *  - CreationWizard para fluxos 3+ steps
 *  - Cada step recebe fields como JSX, não schemas
 *  - Validação fica em cada step, não no wizard
 */
import type { Meta, StoryObj } from "@storybook/react"
import * as React from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../shadcn/Dialog"
import { Button } from "../shadcn/Button"
import { Input } from "../shadcn/Input"
import { Label } from "../shadcn/Label"
import { Card, CardContent } from "../shadcn/Card"
import { Checkbox } from "../shadcn/Checkbox"
import { CreationWizard } from "../blocks/CreationWizard"
import { Plus } from "lucide-react"

const meta: Meta = {
  title: "Screens/Wizard",
  parameters: { layout: "fullscreen" },
}

export default meta
type Story = StoryObj

function BasicFields() {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="name">Nome do produto</Label>
        <Input id="name" placeholder="Ex: Notebook Dell XPS" />
      </div>
      <div>
        <Label htmlFor="sku">SKU</Label>
        <Input id="sku" placeholder="Ex: DELL-XPS-001" />
      </div>
    </div>
  )
}

function CategoryFields() {
  return (
    <div className="space-y-3">
      <Label>Categorias</Label>
      {["Eletrônicos", "Informática", "Acessórios", "Periféricos"].map((cat) => (
        <div key={cat} className="flex items-center gap-2">
          <Checkbox id={cat} />
          <Label htmlFor={cat} className="font-normal">{cat}</Label>
        </div>
      ))}
    </div>
  )
}

function ReviewFields() {
  return (
    <Card>
      <CardContent className="pt-6">
        <h3 className="font-semibold mb-2">Resumo</h3>
        <p className="text-sm text-muted-foreground">
          Revise os dados antes de criar. Após criar, o produto estará disponível imediatamente.
        </p>
      </CardContent>
    </Card>
  )
}

export const NewProduct: Story = {
  render: () => {
    const [open, setOpen] = React.useState(false)
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted p-8">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" /> Criar novo produto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Novo produto</DialogTitle>
              <DialogDescription>Preencha os dados em 3 etapas</DialogDescription>
            </DialogHeader>
            <CreationWizard
              steps={[
                { id: "basic", title: "Dados básicos", content: <BasicFields /> },
                { id: "category", title: "Categoria", content: <CategoryFields /> },
                { id: "review", title: "Revisão", content: <ReviewFields /> },
              ]}
              onComplete={() => {
                console.log("criado")
                setOpen(false)
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    )
  },
}
