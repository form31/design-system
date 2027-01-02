// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { Link } from "react-aria-components";

export interface TopBarProps {
  name: string;
  /** Where the name leads. */
  href: string;
  links: { text: string; href: string; current?: boolean }[];
}

export function TopBar({ name, href, links }: TopBarProps) {
  return (
    <header className="form31-bar form31-steel">
      <Link className="form31-bar-name" href={href}>{name}</Link>
      <nav className="form31-bar-links">
        {links.map((link) => (
          <Link key={link.href} className="" href={link.href} {...(link.current && { "aria-current": "page" })}>{link.text}</Link>
        ))}
      </nav>
    </header>
  );
}
