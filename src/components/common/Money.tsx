import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

interface MoneyProps {
  paise: number;
  className?: string;
}

export function Money({ paise, className }: MoneyProps) {
  return <span className={cn("tabular-nums-data", className)}>{formatINR(paise)}</span>;
}
