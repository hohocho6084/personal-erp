import { create } from 'zustand';

/** 상세 Drawer/Sheet 가 보여 줄 거래 id. 다른 Row 를 누르면 같은 Drawer 의 내용만 바뀐다(FIN3 D9). */
export const useSelectedTx = create<{ id: string | null }>(() => ({ id: null }));
