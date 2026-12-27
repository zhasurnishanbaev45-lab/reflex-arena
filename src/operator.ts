import { useEffect, useState } from "react";
const key = "arena-operator";
async function digest(pin: string, salt = crypto.randomUUID() as string) {
  const enc = new TextEncoder();
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(salt),
      iterations: 600000,
      hash: "SHA-256",
    },
    material,
    256,
  );
  return salt + "." + btoa(String.fromCharCode(...new Uint8Array(bits)));
}
function stored() {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "unavailable";
  }
}
export function useOperator(legacy: string) {
  const [credential, update] = useState(stored);
  const [access, grant] = useState("");
  const protectedMode = !!(credential || legacy);
  const lock = () => grant("");
  const open = !protectedMode || (!!access && access === credential);
  useEffect(() => {
    const changed = () => update(stored());
    window.addEventListener("storage", changed);
    let timer: number;
    const reset = () => {
      clearTimeout(timer);
      timer = window.setTimeout(lock, 120000);
    };
    reset();
    window.addEventListener("keydown", reset);
    window.addEventListener("pointerdown", reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", reset);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("storage", changed);
    };
  }, []);
  async function setup(pin: string) {
    if (pin && !/^\d{4,12}$/.test(pin)) throw Error("Use 4 to 12 digits.");
    const value = pin ? await digest(pin) : "";
    if (stored() !== credential)
      throw Error("Operator settings changed. Reload.");
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    update(value);
    grant(value);
  }
  async function unlock(pin: string) {
    if (!credential && legacy && pin === legacy) {
      const value = await digest(pin);
      localStorage.setItem(key, value);
      update(value);
      grant(value);
      return true;
    }
    if (
      !credential ||
      credential !== (await digest(pin, credential.split(".")[0]))
    )
      return false;
    grant(credential);
    return true;
  }
  return { open, protectedMode, lock, unlock, setup };
}
