"use client";

import { checkUsername } from "@/lib/authentication/auth";
import { IconAt } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Field } from "./FieldText";

type UsernameState = "idle" | "checking" | "ok" | "taken";

export function useUsername() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<UsernameState>("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (value.length < 3) {
      setState("idle");
      setMessage("");
      return;
    }

    let cancelled = false;
    setState("checking");

    const timer = setTimeout(() => {
      checkUsername(value)
        .then((result) => {
          if (cancelled) return;
          setState(result.available ? "ok" : "taken");
          setMessage(result.message ?? "");
        })
        .catch(() => {
          if (!cancelled) setState("idle");
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);

  return { value, setValue, state, message };
}

export function UsernameField({
  username,
}: {
  username: ReturnType<typeof useUsername>;
}) {
  const color =
    username.state === "ok"
      ? "text-green-600"
      : username.state === "taken"
        ? "text-red-600"
        : "text-slate-500";

  return (
    <div>
      <Field
        label="Nome de utilizador"
        icon={<IconAt size={20} />}
        type="text"
        placeholder="ex: ana_silva"
        required
        maxLength={30}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={username.value}
        onChange={(event) =>
          username.setValue(
            event.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ""),
          )
        }
      />
      <p className={`mt-1 min-h-4 text-xs ${color}`}>
        {username.state === "checking" && "A verificar..."}
        {username.state === "ok" && "Disponível"}
        {username.state === "taken" && username.message}
        {username.state === "idle" &&
          "3 a 30 caracteres: letras, números, _ e ."}
      </p>
    </div>
  );
}