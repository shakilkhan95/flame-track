"use client";

import { createContext, useContext, useState } from "react";
import { initialClients } from "../data/clients";

const ClientDataContext = createContext(null);

export default function ClientDataProvider({ children }) {
  const [clients, setClients] = useState(initialClients);

  return <ClientDataContext.Provider value={{ clients, setClients }}>{children}</ClientDataContext.Provider>;
}

export function useClients() {
  const context = useContext(ClientDataContext);
  if (!context) throw new Error("useClients must be used inside ClientDataProvider.");
  return context;
}
