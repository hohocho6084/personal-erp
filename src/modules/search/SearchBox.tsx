import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { normalizeQuery, parseScope, SCOPE_LABEL, searchUrl, type SearchScope } from '../../domain/search';

export interface SearchFrom {
  searchFrom?: string;
}

/** 검색 입력(범위 Select + 입력 + ×). 상단바(Desktop)와 결과 Page 헤더(Mobile)가 같이 쓴다. */
export function SearchBox({ mobile = false, focusOnMount = false }: { mobile?: boolean; focusOnMount?: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sp] = useSearchParams();
  const onSearch = location.pathname === '/search';
  const urlQ = onSearch ? (sp.get('q') ?? '') : '';
  const urlScope = onSearch ? parseScope(sp.get('scope')) : 'all';
  const [text, setText] = useState(urlQ);
  const [scope, setScope] = useState<SearchScope>(urlScope);
  const urlKey = `${onSearch}|${urlQ}|${urlScope}`;
  const [prevKey, setPrevKey] = useState(urlKey);
  if (prevKey !== urlKey) {
    setPrevKey(urlKey);
    setText(urlQ);
    setScope(urlScope);
  }
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focusOnMount) input.current?.focus();
  }, [focusOnMount]);
  const from = (location.state as SearchFrom | null)?.searchFrom;

  const go = (q: string, s: SearchScope) => {
    if (!q) return; // 빈 검색어 · 공백만은 제출하지 않는다
    navigate(searchUrl({ q, scope: s }), {
      replace: onSearch,
      state: { searchFrom: onSearch ? from : `${location.pathname}${location.search}` } satisfies SearchFrom,
    });
  };

  const submit = () => go(normalizeQuery(text), scope);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return; // 한글 IME 조합 중 Enter (TD R8)
    e.preventDefault();
    submit();
  };

  const onScope = (s: SearchScope) => {
    setScope(s);
    const q = normalizeQuery(text);
    if (onSearch && q) go(q, s);
  };

  const clear = () => {
    setText('');
    if (onSearch) navigate(from ?? '/');
    else input.current?.focus();
  };

  const h = mobile ? 'min-h-11' : 'min-h-9';
  return (
    <div className={`flex min-w-0 flex-1 items-center rounded-control border border-border bg-canvas px-2 ${h}`}>
      <select
        aria-label="검색 범위"
        value={scope}
        onChange={(e) => onScope(e.target.value as SearchScope)}
        className={`shrink-0 border-r border-border bg-transparent pr-2 text-sm font-semibold ${h}`}
      >
        {(Object.keys(SCOPE_LABEL) as SearchScope[]).map((k) => (
          <option key={k} value={k}>
            {SCOPE_LABEL[k]}
          </option>
        ))}
      </select>
      <input
        ref={input}
        type="search"
        role="searchbox"
        aria-label="통합 검색"
        placeholder="일정 · 메일 · 지출 검색"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        className={`min-w-0 flex-1 bg-transparent px-2 text-sm outline-none [&::-webkit-search-cancel-button]:hidden ${h}`}
      />
      {(text !== '' || onSearch) && (
        <button
          type="button"
          aria-label="검색어 지우고 닫기"
          onClick={clear}
          className={`inline-flex shrink-0 items-center justify-center rounded-control text-ink hover:bg-surface-1 ${mobile ? 'size-11' : 'size-8'}`}
        >
          ×
        </button>
      )}
    </div>
  );
}
