import NextLink from "next/link";
import React from "react";
import { Logo } from "../logo";
import { Link } from "../link";

export const Navbar = () => {
  return (
    <div className="nav__container">
      <nav className="container container-mw-xl">
        <div>
          {/* A client-side link: a full reload would redraw the logo at rest and replay its hover. */}
          <NextLink className="logo__name" href="/">
            <Logo className="logo" />
            <span
              style={{
                position: "absolute",
                width: 0,
                height: 0,
                overflow: "hidden",
              }}
            >
              Nathan Manske
            </span>
          </NextLink>
        </div>
        <div>
          <ul className="nav__links">
            <li>
              <Link href="/" className="smalls nav__link">
                Work
              </Link>
            </li>
            <li>
              <Link href="/about" className="smalls nav__link">
                About
              </Link>
            </li>
          </ul>
        </div>
      </nav>
    </div>
  );
};
