import React, { useContext, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Moon } from "./svg/Moon";
import { Sun } from "./svg/Sun";
import { Search } from "./Search";
import { DispatchStore, GlobalState } from "../../pages/_app";
import type { NavItemProps, IconProps, NavListProps } from "../types";
import { NAV_ITEMS as navItems } from "../constants";

export const Icon = ({ isDarkMode }: IconProps) => (isDarkMode ? <Sun /> : <Moon />);

export function DarkmodeToggle() {
  const state = useContext(GlobalState);
  const dispatch = useContext(DispatchStore);
  const isDarkMode = state?.isDarkMode ?? false;
  const handleToggle = () => {
    const payload = !isDarkMode;
    dispatch?.({ type: "SET_IS_DARKMODE", payload });
  };

  return (
    <button className="site-nav__toggle" onClick={handleToggle} title="Toggle Darkmode">
      <Icon isDarkMode={isDarkMode} />
    </button>
  );
}

export const NavItem = ({ alias, componentName, name, path }: NavItemProps) => (
  <li className={`${componentName}__item ${componentName}__item--${alias}`}>
    <Link className={`${componentName}__link ${componentName}__link--${alias}`} href={path}>
      {name}
    </Link>
  </li>
);

export function Header() {
  return (
    <nav id="site-nav" className="site-nav" itemType="http://schema.org/SiteNavigationElement">
      <section className="site-nav__container">
        <Link href="/" className="logo">
          <h3 className="logo__title">j</h3>
        </Link>
        <NavList componentName="site-nav" navItems={navItems} />
        <div className="site-nav__actions">
          <Search />
          <DarkmodeToggle />
        </div>
      </section>
    </nav>
  );
}

export function NavList({ componentName, navItems }: NavListProps) {
  const { measure, count } = useVisibleLinks(navItems.length);
  const labels = navItems.map(({ alias, name }) => <span key={alias}>{name}</span>);
  const links = navItems.map((item) => (
    <NavItem key={item.alias} componentName={componentName} {...item} />
  ));
  const visible = links.slice(0, count);
  const overflow = links.slice(count);
  return (
    <div className="site-nav__links">
      <div ref={measure} className="site-nav__measure" aria-hidden="true">
        <span className="site-nav__more">More</span>
        {labels}
      </div>
      <ul className="site-nav__items">
        {visible}
        <MoreLinks>{overflow}</MoreLinks>
      </ul>
    </div>
  );
}

function MoreLinks({ children }: { children: React.ReactNode[] }) {
  if (!children.length) return null;
  const close = (event: React.MouseEvent<HTMLUListElement>) => event.currentTarget.hidePopover();
  return (
    <li>
      <button className="site-nav__more" type="button" popoverTarget="more-links">
        More
      </button>
      <ul className="site-nav__dropdown" id="more-links" popover="auto" onClick={close}>
        {children}
      </ul>
    </li>
  );
}

function useVisibleLinks(total: number) {
  const measure = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(total);
  useLayoutEffect(() => {
    const row = measure.current;
    if (!row?.showPopover) return;
    const update = () => setCount(countFittingLinks(row));
    const observer = new ResizeObserver(update);
    observer.observe(row);
    Array.from(row.children).forEach((label) => observer.observe(label));
    update();
    const disconnect = observer.disconnect.bind(observer);
    return disconnect;
  }, [total]);
  const layout = { measure, count };
  return layout;
}

function countFittingLinks(row: HTMLElement) {
  const { width, right } = row.getBoundingClientRect();
  const [, ...links] = Array.from(row.children, (label) => label.getBoundingClientRect());
  const last = links.at(-1);
  if (!last) return 0;
  const fullWidth = last.right - links[0].left;
  const total = links.length;
  if (fullWidth <= width) return total;
  // More comes first in the measuring row, so each right edge includes its width and gap.
  const count = links.filter((link) => link.right <= right).length;
  return count;
}

export default Header;
