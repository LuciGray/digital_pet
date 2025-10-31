import { PetInfoView } from "@/components/PetInfoView";
import { Suspense } from "react";

export default function PetPage() {
  return (
    <main className="w-full px-4 py-6">
      <Suspense fallback={<div />}> 
        <PetInfoView />
      </Suspense>
    </main>
  );
}


