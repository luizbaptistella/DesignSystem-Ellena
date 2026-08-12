/**
 * Tela de Detalhe — composição canônica.
 *
 * Regra de composição:
 *  - DataTable com onRowClick que abre DetailDrawer
 *  - DetailDrawer SEMPRE controlado (open + onOpenChange)
 *  - Dentro do drawer: ActivityTimeline com eventos do item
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
import { DataTable } from "../blocks/DataTable"
import { DetailDrawer } from "../blocks/DetailDrawer"
import { ActivityTimeline } from "../blocks/ActivityTimeline"
import { FileText } from "lucide-react"

const meta: Meta = {
  title: "Screens/Detail",
  parameters: { layout: "fullscreen" },
}

export default meta
type Story = StoryObj

const MOCK_COLUMNS = [
  { key: "name", header: "Nome" },
  { key: "category", header: "Categoria" },
  { key: "updated", header: "Atualizado" },
]

const MOCK_DATA = [
  { id: 1, name: "Contrato 2025-01", category: "Contratos", updated: "há 2h" },
  { id: 2, name: "Proposta Palmeiras", category: "Propostas", updated: "há 1 dia" },
  { id: 3, name: "Relatório Q3", category: "Relatórios", updated: "há 3 dias" },
]

const MOCK_EVENTS = [
  { id: "1", title: "Documento criado", timestamp: "01/01/2025", icon: "file" },
  { id: "2", title: "Revisado por Maria", timestamp: "02/01/2025", icon: "user" },
  { id: "3", title: "Aprovado", timestamp: "03/01/2025", icon: "check" },
  { id: "4", title: "Assinado", timestamp: "04/01/2025", icon: "check" },
]

export const WithDrawerOpen: Story = {
  render: () => {
    const [selectedId, setSelectedId] = React.useState<number | null>(1)
    const selected = MOCK_DATA.find((d) => d.id === selectedId)

    return (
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
            <PageHeader title="Documentos" description="Clique em uma linha para ver detalhes" />
            <DataTable
              columns={MOCK_COLUMNS}
              data={MOCK_DATA}
              onRowClick={(row) => setSelectedId(row.id)}
            />
          </main>

          <DetailDrawer
            open={!!selected}
            onOpenChange={(open) => !open && setSelectedId(null)}
            title={selected?.name || ""}
            description={selected?.category}
          >
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-semibold mb-2">Histórico</h4>
                <ActivityTimeline events={MOCK_EVENTS} />
              </div>
            </div>
          </DetailDrawer>
        </div>
      </SidebarProvider>
    )
  },
}
