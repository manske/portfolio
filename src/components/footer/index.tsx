import NextLink from "next/link";

import { Dribble } from "../icons/dribbble";
import { GitHub } from "../icons/github";
import { TikTok } from "../icons/tiktok";
import { Link } from "../link";
import { Logo } from "../logo";

export const Footer = () => {
  return (
    <div className="footer__outer__container">
      <div className="container footer__container container-mw-xl">
        <div>
          {/* A client-side link: a full reload would redraw the logo at rest and replay its hover. */}
          <NextLink className="logo__name" href="/">
            <Logo className="logo" />
          </NextLink>
        </div>
        <div className="footer__row">
          <div className="footer__icons">
            <a
              className="footer__icon__link"
              href="https://dribbble.com/manskee"
            >
              <Dribble className="footer__icon" />
            </a>

            <a className="footer__icon__link" href="https://github.com/manske">
              <GitHub className="footer__icon" />
            </a>

            <a
              className="footer__icon__link"
              href="https://youtu.be/Bag1gUxuU0g?si=5OKH5CvOhd0GT1Y-"
            >
              <TikTok className="footer__icon" />
            </a>
          </div>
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
      </div>
    </div>
  );
};
