import * as React from "react"
import { Slot, Slottable } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "../../lib/utils"

const loadingButtonVariants = cva(
  "relative inline-flex items-center justify-center whitespace-nowrap rounded-md text-label-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none ring-offset-background overflow-hidden",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:shadow-md",
        destructive:
          "bg-destructive text-destructive-foreground shadow hover:shadow-md",
        success:
          "bg-success text-success-foreground shadow hover:shadow-md",
        outline:
          "border border-input bg-background shadow-sm hover:shadow hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:shadow hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-label-sm",
        lg: "h-10 rounded-md px-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface LoadingButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">,
    VariantProps<typeof loadingButtonVariants> {
  /** Renderiza o filho como elemento principal (para usar com Links) */
  asChild?: boolean
  /** Conteúdo do botão (label, ícones, etc.) */
  children?: React.ReactNode
  /** Se true, o botão fica desabilitado e mostra o indicador de progresso */
  isLoading?: boolean
  /** Valor do progresso de 0 a 100. Quando omitido, mostra loading indeterminado */
  progress?: number
  /** Se true, mostra o percentual de progresso (ex: "45%") */
  showProgressLabel?: boolean
  /** 
   * Estilo do indicador de loading.
   * - `progress`: barra de progresso horizontal inferior
   * - `fill`: barra de progresso preenchendo todo o fundo do botão
   * - `spinner`: spinner tradicional girando
   */
  loadingIndicator?: "progress" | "fill" | "spinner"
}

/**
 * @description
 * Variação do Button com indicador de carregamento em formato de Progress Bar.
 * 
 * **REGRAS PARA A IA:**
 * - Use `isLoading={true}` para ativar o estado de loading.
 * - Use `progress={n}` para mostrar progresso real (0-100). Sem essa prop, fica indeterminado.
 * - Use `showProgressLabel` para exibir a porcentagem ao lado da barra.
 * - Use `loadingIndicator="spinner"` se preferir o comportamento clássico.
 * - Quando `isLoading` é true, o botão fica automaticamente desabilitado.
 */
const LoadingButton = React.forwardRef<HTMLButtonElement, LoadingButtonProps>(
  ({ 
    className, 
    variant, 
    size, 
    asChild = false, 
    isLoading = false, 
    progress,
    showProgressLabel = false,
    loadingIndicator = "progress",
    children, 
    disabled, 
    ...props 
  }, ref) => {
    const Comp = asChild ? Slot : "button"
    
    const isProgress = isLoading && loadingIndicator === "progress"
    const isFill = isLoading && loadingIndicator === "fill"
    const isSpinner = isLoading && loadingIndicator === "spinner"
    const barHeight = size === "sm" ? "h-0.5" : size === "lg" ? "h-1" : "h-1"

    return (
      <Comp
        className={cn(
          loadingButtonVariants({ variant, size, className }),
          disabled && !isLoading && "opacity-50",
          isLoading && "opacity-100",
          isFill && "bg-slate-300 text-white hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-700 shadow-inner"
        )}
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        {...props}
      >
        {isFill && (
          <div 
            className="absolute inset-y-0 left-0 bg-primary transition-all duration-300 ease-out rounded-l-md"
            style={{ 
              width: progress !== undefined ? `${Math.min(100, Math.max(0, progress))}%` : "100%" 
            }}
            aria-hidden="true"
          >
            {progress === undefined && (
              <div className="h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-indeterminate-progress" />
            )}
          </div>
        )}

        <span className="relative z-10 flex items-center justify-center gap-2">
          <Slottable>{children}</Slottable>

          {isSpinner && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}

          {(isProgress || isFill) && showProgressLabel && progress !== undefined && (
            <span 
              className="text-xs font-mono tabular-nums opacity-90"
              aria-live="polite"
            >
              {Math.round(progress)}%
            </span>
          )}
        </span>

        {isProgress && (
          <div 
            className={cn(
              "absolute bottom-0 left-0 right-0 bg-black/20",
              barHeight
            )}
            aria-hidden="true"
          >
            {progress !== undefined ? (
              <div 
                className="h-full bg-white/50 transition-all duration-300 ease-out"
                style={{ 
                  width: `${Math.min(100, Math.max(0, progress))}%` 
                }}
              />
            ) : (
              <div className="relative h-full w-full overflow-hidden">
                <div className="absolute h-full w-1/3 bg-white/50 animate-indeterminate-progress" />
              </div>
            )}
          </div>
        )}
      </Comp>
    )
  }
)
LoadingButton.displayName = "LoadingButton"

export interface AutoUnlockButtonProps extends Omit<LoadingButtonProps, "progress" | "isLoading"> {
  /** Tempo total de carregamento em milissegundos antes de habilitar o botão */
  durationMs: number
  /** Callback chamado quando o botão é destravado */
  onUnlock?: () => void
}

/**
 * @description
 * Variação do LoadingButton que inicia desabilitado, preenche a barra ao longo do tempo (durationMs),
 * e depois se torna habilitado para o clique. Ideal para termos de uso, cooldowns ou delays obrigatórios.
 */
const AutoUnlockButton = React.forwardRef<HTMLButtonElement, AutoUnlockButtonProps>(
  ({ durationMs, onUnlock, loadingIndicator = "fill", disabled, ...props }, ref) => {
    const [progress, setProgress] = React.useState(0)
    const [isLocked, setIsLocked] = React.useState(true)

    React.useEffect(() => {
      if (!isLocked) return

      const updateInterval = 16 // ~60fps para animação super suave
      const step = (updateInterval / durationMs) * 100

      const timer = setInterval(() => {
        setProgress((prev) => {
          const next = prev + step
          if (next >= 100) {
            clearInterval(timer)
            return 100
          }
          return next
        })
      }, updateInterval)

      return () => clearInterval(timer)
    }, [durationMs, isLocked])

    // Efeito separado apenas para reagir quando atinge 100%
    React.useEffect(() => {
      if (isLocked && progress >= 100) {
        setIsLocked(false)
        onUnlock?.()
      }
    }, [progress, isLocked, onUnlock])

    return (
      <LoadingButton
        ref={ref}
        isLoading={isLocked}
        progress={isLocked ? progress : undefined}
        loadingIndicator={loadingIndicator}
        disabled={disabled || isLocked}
        {...props}
      />
    )
  }
)
AutoUnlockButton.displayName = "AutoUnlockButton"

export { LoadingButton, AutoUnlockButton, loadingButtonVariants }
