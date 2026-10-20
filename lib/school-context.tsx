"use client";

import React, { createContext, useContext, useState } from "react";
import { SchoolConfig } from "@/lib/types";

interface SchoolContextType {
  school: SchoolConfig;
  setSchool: (school: SchoolConfig) => void;
}

const defaultSchool: SchoolConfig = {
  id: "ssb-001",
  name: "Akademi Binna Banua",
  subdomain: "binnabanua",
  logo: "/bb.png",
  primaryColor: "#0284c7", // Sky blue 600 - cocok dengan referensi
  accentColor: "#f97316",  // Orange 500 - untuk badge/ikon
  tagline: "Membentuk Juara Sejak Usia Dini",
};

const SchoolContext = createContext<SchoolContextType>({
  school: defaultSchool,
  setSchool: () => {},
});

export const SchoolProvider = ({ children }: { children: React.ReactNode }) => {
  const [school, setSchool] = useState<SchoolConfig>(defaultSchool);

  return (
    <SchoolContext.Provider value={{ school, setSchool }}>
      {children}
    </SchoolContext.Provider>
  );
};

export const useSchool = () => useContext(SchoolContext);
