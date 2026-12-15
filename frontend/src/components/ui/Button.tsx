import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// shadcn/ui-style button, tuned to the SYN6 palette
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background,color,border,box-shadow,transform] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "btn-gloss bg-primary bg-[linear-gradient(180deg,#f6dc86_0%,#d4af37_55%,#b48c22_100%)] text-bg font-semibold hover:brightness-110 shadow-[inset_0_-2px_0_rgba(0,0,0,.25),0_0_0_1px_rgba(212,175,55,.5),0_8px_24px_-8px_rgba(212,175,55,.6)] hover:shadow-[0_0_0_1px_rgba(247,215,116,.6),0_10px_30px_-8px_rgba(247,215,116,.45)]",
        outline: "border border-line bg-transparent text-fg hover:border-accent/60 hover:text-accent",
        ghost: "text-muted hover:text-fg hover:bg-white/5",
        subtle: "bg-card-2 text-fg hover:bg-[#2a2318] border border-line",
        danger: "bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25",
      },
      size: {
        sm: "h-9 rounded-lg px-3 text-sm",
        md: "h-11 rounded-[10px] px-5 text-[0.95rem]",
        lg: "h-13 rounded-xl px-7 text-base",
        icon: "size-10 rounded-[10px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={asChild ? undefined : disabled || loading}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";
