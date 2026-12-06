import { Suspense } from "react";
import { ExpensesView } from "@/features/expenses/components/ExpensesView";

export default function ExpensesPage() {
  return (
    <Suspense>
      <ExpensesView />
    </Suspense>
  );
}
