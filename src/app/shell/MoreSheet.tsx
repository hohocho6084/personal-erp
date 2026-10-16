import { Link } from 'react-router';

const ITEMS = [
  { to: '/memo', label: '메모·할 일' },
  { to: '/mail', label: '메일' },
  { to: '/settings', label: '설정' },
  { to: '/settings/integrations', label: '연동 상태' },
];

export function MoreSheetContent({ onSelect }: { onSelect: () => void }) {
  return (
    <ul className="flex flex-col">
      {ITEMS.map((i) => (
        <li key={i.to + i.label}>
          <Link to={i.to} onClick={onSelect} className="flex min-h-11 items-center px-2 text-sm">
            {i.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
