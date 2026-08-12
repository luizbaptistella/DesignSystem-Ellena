/**
 * Tela de Dashboard — composição canônica.
 *
 * Regra de composição:
 *  - SidebarProvider com Sidebar + Topbar + main
 *  - PageHeader no topo do main
 *  - DashboardMetrics em grid de 4
 *  - DashboardCharts + ActivityTimeline abaixo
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
import { Topbar, TopbarLeft, TopbarRight } from "../blocks/Topbar"
import { PageHeader } from "../blocks/PageHeader"
import { DashboardMetrics } from "../blocks/DashboardMetrics"
import { DashboardCharts } from "../blocks/DashboardCharts"
import { ActivityTimeline } from "../blocks/ActivityTimeline"
import { Button } from "../shadcn/Button"
import { Avatar, AvatarFallback } from "../shadcn/Avatar"
import {
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  Bell,
  Search,
} from "lucide-react"

const meta: Meta = {
  title: "Screens/Dashboard",
  parameters: { layout: "fullscreen" },
}

export default meta
type Story = StoryObj

const MOCK_METRICS = [
  { label: "Usuários ativos", value: "2.847", trend: { value: 12, direction: "up" as const } },
  { label: "Documentos", value: "18.392", trend: { value: 8, direction: "up" as const } },
  { label: "Pendentes", value: "47", trend: { value: 3, direction: "down" as const } },
  { label: "Taxa de conclusão", value: "94%", trend: { value: 1, direction: "up" as const } },
]

const MOCK_EVENTS = [
  { id: "1", title: "Documento aprovado", description: "Contrato #1234 foi aprovado por Maria Silva", timestamp: "há 5 min", icon: "check" },
  { id: "2", title: "Novo usuário", description: "João Santos entrou na equipe Vendas", timestamp: "há 1h", icon: "user" },
  { id: "3", title: "Relatório gerado", description: "Relatório mensal de Q3 disponível", timestamp: "há 2h", icon: "file" },
]

export const Default: Story = {
  render: () => (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader title="oneDocs" />
        <SidebarContent>
          <SidebarItem icon={<LayoutDashboard className="h-4 w-4" />} label="Dashboard" active />
          <SidebarItem icon={<Users className="h-4 w-4" />} label="Usuários" />
          <SidebarItem icon={<FileText className="h-4 w-4" />} label="Documentos" />
          <SidebarItem icon={<Settings className="h-4 w-4" />} label="Configurações" />
        </SidebarContent>
      </Sidebar>

      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar>
          <TopbarLeft>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="Buscar..."
                className="h-9 w-64 rounded-md border border-input bg-background pl-9 pr-3 text-sm"
              />
            </div>
          </TopbarLeft>
          <TopbarRight>
            <Button variant="ghost" size="icon"><Bell className="h-4 w-4" /></Button>
            <Avatar className="h-8 w-8">
              <AvatarFallback>MS</AvatarFallback>
            </Avatar>
          </TopbarRight>
        </Topbar>

        <main className="flex-1 overflow-auto p-6 space-y-6">
          <PageHeader
            title="Dashboard"
            description="Visão geral do seu ambiente"
            actions={<Button>Nova ação</Button>}
          />
          <DashboardMetrics metrics={MOCK_METRICS} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <DashboardCharts />
            </div>
            <div>
              <ActivityTimeline events={MOCK_EVENTS} />
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  ),
}
