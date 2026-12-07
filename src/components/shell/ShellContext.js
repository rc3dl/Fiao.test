import { createContext, useContext } from "react";

// Indica a Navbar y Footer que la página se está mostrando dentro del shell web autenticado
// (barra lateral + cabecera de contexto), para que no dibujen su propio encabezado ni pie.
const ShellContext = createContext(false);

export const ShellProvider = ShellContext.Provider;
export const useInShell = () => useContext(ShellContext);
