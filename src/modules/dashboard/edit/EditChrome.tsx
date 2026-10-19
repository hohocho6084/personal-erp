import { createContext, useContext, type ReactNode } from 'react';

/** 편집 중 위젯 Header 를 ≡ · 라벨 · ⋯ 로 바꿔 끼우는 Context. null 이면 일반 모드. */
export interface EditChromeValue {
  header: (title: ReactNode) => ReactNode;
}

export const EditChromeContext = createContext<EditChromeValue | null>(null);
export const useEditChrome = () => useContext(EditChromeContext);
