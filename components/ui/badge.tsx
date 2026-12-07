import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", {
  variants: {
    variant: {
      default: "bg-accent text-accent-ink",
      secondary: "bg-elevated text-secondary",
      success: "bg-accent-soft text-accent",
      warning: "bg-warning-soft text-warning",
      danger: "bg-critical-soft text-critical",
      info: "bg-info-soft text-info"
    }
  },
  defaultVariants: {
    variant: "secondary"
  }
});

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
