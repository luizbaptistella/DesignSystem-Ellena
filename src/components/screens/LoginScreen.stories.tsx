/**
 * Tela de Login — composição canônica.
 *
 * Regra de composição:
 *  - MarketingBanner variant="split" como wrapper
 *  - Logo + LoginForm dentro
 *  - Centralizado vertical e horizontalmente
 */
import type { Meta, StoryObj } from "@storybook/react"
import { MarketingBanner } from "../blocks/MarketingBanner"
import { Logo } from "../shadcn/Logo"
import { LoginForm } from "../blocks/LoginForm"
import { Button } from "../shadcn/Button"
import { Mail } from "lucide-react"

const meta: Meta = {
  title: "Screens/Login",
  parameters: { layout: "fullscreen" },
}

export default meta
type Story = StoryObj

export const Default: Story = {
  render: () => (
    <div className="min-h-screen flex items-center justify-center bg-muted p-4">
      <MarketingBanner
        variant="split"
        title="Bem-vindo de volta"
        description="Acesse sua conta para continuar gerenciando seus documentos."
        action={
          <Button variant="outline" size="lg">
            <Mail className="mr-2 h-4 w-4" /> Falar com suporte
          </Button>
        }
        className="w-full max-w-5xl"
      >
        <div className="flex flex-col items-center gap-8 max-w-md w-full">
          <Logo variant="full" className="h-8" />
          <LoginForm onSubmit={(e) => console.log("submit", e)} />
        </div>
      </MarketingBanner>
    </div>
  ),
}

export const Loading: Story = {
  render: () => (
    <div className="min-h-screen flex items-center justify-center bg-muted p-4">
      <MarketingBanner variant="split" className="w-full max-w-5xl">
        <div className="flex flex-col items-center gap-8 max-w-md w-full">
          <Logo variant="full" className="h-8" />
          <LoginForm isLoading onSubmit={() => {}} />
        </div>
      </MarketingBanner>
    </div>
  ),
}

export const WithError: Story = {
  render: () => (
    <div className="min-h-screen flex items-center justify-center bg-muted p-4">
      <MarketingBanner variant="split" className="w-full max-w-5xl">
        <div className="flex flex-col items-center gap-8 max-w-md w-full">
          <Logo variant="full" className="h-8" />
          <LoginForm
            errorMessage="Credenciais inválidas. Verifique email e senha."
            onSubmit={() => {}}
          />
        </div>
      </MarketingBanner>
    </div>
  ),
}
