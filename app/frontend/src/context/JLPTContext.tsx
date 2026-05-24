import React, { createContext, useContext, useState } from 'react';

type JLPTLevel = 'ALL' | 'N1' | 'N2' | 'N3' | 'N4' | 'N5';

interface JLPTContextType {
  selectedLevel: JLPTLevel;
  setSelectedLevel: (level: JLPTLevel) => void;
}

const JLPTContext = createContext<JLPTContextType>({
  selectedLevel: 'ALL',
  setSelectedLevel: () => {},
});

export const JLPTProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedLevel, setSelectedLevel] = useState<JLPTLevel>('ALL');
  return (
    <JLPTContext.Provider value={{ selectedLevel, setSelectedLevel }}>
      {children}
    </JLPTContext.Provider>
  );
};

export const useJLPT = () => useContext(JLPTContext);
export type { JLPTLevel };