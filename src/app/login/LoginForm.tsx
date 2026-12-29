"use client";

import { useState, useTransition } from "react";
import { Button, Input } from "@/components/ui";
import { iniciarSesionAction } from "@/app/actions/auth";

export function LoginForm() {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const entrada = { email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? "") };

    setMensaje(null);
    startTransition(async () => {
      try {
        // Si las credenciales son correctas, el servidor redirige a /admin y no vuelve aquí
        const r = await iniciarSesionAction(entrada);
        if (r && !r.ok) setMensaje(r.mensaje);
      } catch {
        setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-gutter-md">
      <Input name="email" type="email" label="Correo" autoComplete="username" autoFocus />
      <Input name="password" type="password" label="Contraseña" autoComplete="current-password" />
      {mensaje && (
        <p role="alert" data-testid="login-error" className="rounded-sm border border-error p-gutter-sm text-body-md text-error">
          {mensaje}
        </p>
      )}
      <Button type="submit" className="w-full" loading={pendiente}>
        Ingresar
      </Button>
    </form>
  );
}