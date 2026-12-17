import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export default function AccesoPage() {
  // AuthForm lee ?modo con useSearchParams: con Cache Components necesita
  // un límite de Suspense para que el resto de la ruta se prerenderice.
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
