import { Suspense } from "react";
import { Community } from "../components/community";

export default function Page() {
  return (
    <Suspense fallback={<main role="status">Cargando comunidad…</main>}>
      <Community />
    </Suspense>
  );
}
