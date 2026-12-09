"use client";

import { createContext, useContext, useState } from "react";
import { initialClients } from "../data/clients";
import { initialSites } from "../data/sites";
import { initialExtinguisherGroups } from "../data/extinguisher-groups";
import { initialPreferences, initialTechnicianProfile } from "../data/settings";

const ClientDataContext = createContext(null);

export default function ClientDataProvider({ children }) {
  const [clients, setClients] = useState(initialClients);
  const [sites, setSites] = useState(initialSites);
  const [extinguisherGroups, setExtinguisherGroups] = useState(initialExtinguisherGroups);
  const [technicianProfile, setTechnicianProfile] = useState(initialTechnicianProfile);
  const [preferences, setPreferences] = useState(initialPreferences);

  return <ClientDataContext.Provider value={{ clients, setClients, sites, setSites, extinguisherGroups, setExtinguisherGroups, technicianProfile, setTechnicianProfile, preferences, setPreferences }}>{children}</ClientDataContext.Provider>;
}

export function useClients() {
  const context = useContext(ClientDataContext);
  if (!context) throw new Error("useClients must be used inside ClientDataProvider.");
  return context;
}
