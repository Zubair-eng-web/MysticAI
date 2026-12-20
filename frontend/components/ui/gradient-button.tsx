import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

const sizes = { sm: "h-9 px-4 text-sm", md: "h-11 px-5 text-sm", lg: "h-12 px-7 text-base" };

type Props = {
  size?: keyof typeof sizes;
  href?: string;
  children: ReactNode;
  className?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function GradientButton({ size = "md", href, children, className, ...rest }: Props) {
  const classes = cn(
    "ab ab-aurora gbtn btn-accent relative inline-flex items-center justify-center gap-2 rounded-xl font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
    sizes[size],
    className,
  );
  if (href) {
    return <Link href={href} className={classes}>{children}</Link>;
  }
  return <button className={classes} {...rest}>{children}</button>;
}