"use client"

import { useFormStatus } from "react-dom";
import { buttonVariants } from "@/components/ui/button";

interface AuthSubmitButtonProps {
  label: string;
  pendingLabel: string;
}

export function AuthSubmitButton({ label, pendingLabel }: AuthSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonVariants({ size: "lg", className: "w-full" })}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
