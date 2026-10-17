import { NavLink } from 'react-router';
import { IntegrationBox } from './IntegrationBox';
import { MODULES, SETTINGS, type NavItem } from '../routes';

function Item({ item, rail }: { item: NavItem; rail: boolean }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      aria-label={rail ? item.label : undefined}
      title={rail ? item.label : undefined}
      className={({ isActive }) =>
        `flex min-h-9 items-center gap-2 rounded-nav px-2 text-sm text-text ${rail ? 'justify-center' : ''} ${
          isActive ? 'bg-surface-2 font-semibold text-ink' : 'hover:bg-surface-1'
        }`
      }
    >
      <span aria-hidden="true">{item.icon}</span>
      {!rail && <span>{item.label}</span>}
    </NavLink>
  );
}

/** Desktop(>=1024): 전체 Sidebar / Tablet(768-1023): 아이콘 Rail (TD-A03) */
export function Sidebar({ rail }: { rail: boolean }) {
  return (
    <nav
      aria-label="주 메뉴"
      className={`flex shrink-0 flex-col gap-1 border-r border-border p-3 ${rail ? 'w-16' : 'w-56'}`}
    >
      {!rail && <div className="mb-3 px-2 font-serif text-xl font-light text-ink">MY.ERP</div>}
      {MODULES.map((m) => (
        <Item key={m.to} item={m} rail={rail} />
      ))}
      <hr className="my-2 border-border" />
      <Item item={SETTINGS} rail={rail} />
      {!rail && <IntegrationBox />}
    </nav>
  );
}
