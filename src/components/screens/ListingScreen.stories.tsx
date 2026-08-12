/**
 * Tela de Listagem — composição canônica.
 *
 * Regra de composição:
 *  - SidebarProvider + Topbar + main
 *  - PageHeader com action de "criar"
 *  - AdvancedFilter acima da tabela
 *  - DataTable OU EmptyState (nunca sem EmptyState quando data é vazia)
 */
import type { Meta, StoryObj } from "@storybook/react"
import * as React from "react"
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarItem,
} from "../blocks/Sidebar"
import { Topbar } from "../blocks/Topbar"
import { PageHeader } from "../blocks/PageHeader"
import { AdvancedFilter } from "../blocks/AdvancedFilter"
import { DataTable } from "../blocks/DataTable"
import { EmptyState } from "../blocks/EmptyState"
import { Button } from "../shadcn/Button"
import { Plus, FileText } from "lucide-react"

const meta: Meta = {
  title: "Screens/Listing",
  parameters: { layout: "fullscreen" },
}

export default meta
type Story = StoryObj

const MOCK_COLUMNS = [
  { key: "name", header: "Nome", sortable: true },
  { key: "email", header: "Email", sortable: true },
  { key: "role", header: "Função" },
  { key: "status", header: "Status" },
  { key: "createdAt", header: "Criado em", sortable: true },
]

const MOCK_DATA = [
  { id: 1, name: "Maria Silva", email: "maria@onebox.com", role: "Admin", status: "Ativo", createdAt: "2025-01-15" },
  { id: 2, name: "João Santos", email: "joao@onebox.com", role: "Editor", status: "Ativo", createdAt: "2025-02-20" },
  { id: 3, name: "Ana Costa", email: "ana@onebox.com", role: "Viewer", status: "Pendente", createdAt: "2025-03-10" },
  { id: 4, name: "Pedro Lima", email: "pedro@onebox.com", role: "Editor", status: "Ativo", createdAt: "2025-04-05" },
  { id: 5, name: "Carla Souza", email: "carla@onebox.com", role: "Admin", status: "Inativo", createdAt: "2025-05-12" },
]

export const WithData: Story = {
  render: () => (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader title="oneDocs" />
        <SidebarContent>
          <SidebarItem icon={<FileText className="h-4 w-4" />} label="Documentos" active />
        </SidebarContent>
      </Sidebar>

      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar>
          <div />
          <div />
        </Topbar>

        <main className="flex-1 overflow-auto p-6 space-y-4">
          <PageHeader
            title="Usuários"
            description="Gerencie os usuários do seu workspace"
            actions={
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Novo usuário
              </Button>
            }
          />
          <AdvancedFilter
            fields={[
              { name: "name", label: "Nome", type: "text" },
              { name: "role", label: "Função", type: "select", options: ["Admin", "Editor", "Viewer"] },
              { name: "status", label: "Status", type: "select", options: ["Ativo", "Inativo", "Pendente"] },
            ]}
            onApply={() => {}}
          />
          <DataTable columns={MOCK_COLUMNS} data={MOCK_DATA} />
        </main>
      </div>
    </SidebarProvider>
  ),
}

export const Empty: Story = {
  render: () => (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader title="oneDocs" />
        <SidebarContent>
          <SidebarItem icon={<FileText className="h-4 w-4" />} label="Documentos" active />
        </SidebarContent>
      </Sidebar>

      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar><div /><div /></Topbar>
        <main className="flex-1 overflow-auto p-6 space-y-4">
          <PageHeader
            title="Usuários"
            description="Gerencie os usuários do seu workspace"
            actions={
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Novo usuário
              </Button>
            }
          />
          <AdvancedFilter
            fields={[
              { name: "name", label: "Nome", type: "text" },
              { name: "role", label: "Função", type: "select", options: ["Admin", "Editor", "Viewer"] },
            ]}
            onApply={() => {}}
          />
          <EmptyState
            title="Nenhum usuário encontrado"
            description="Comece criando o primeiro usuário do seu workspace."
            action={<Button><Plus className="mr-2 h-4 w-4" /> Novo usuário</Button>}
          />
        </main>
      </div>
    </SidebarProvider>
  ),
}
