import styled from 'styled-components';

import { color, font, fontWeight, LEAF_PATH, media, transition } from '@/design-system';

type LogoProps = {
  /** `md` for the header and menu, `lg` for the footer. */
  size?: 'md' | 'lg';
  className?: string;
};

/**
 * Brasika wordmark: "Brasika" set in the display serif, with a clay leaf as
 * the dot of the "i". Live text (not an image), so it is sharp at any size and
 * follows the theme — on `theme.inverse` it turns light on its own.
 */
const Logo = ({ size = 'md', className }: LogoProps) => (
  <Wordmark role='img' aria-label='Brasika' $size={size} className={className}>
    <span aria-hidden='true'>
      Bras
      <DotlessI>
        ı
        <Leaf viewBox='0 0 24 24'>
          <path d={LEAF_PATH} />
        </Leaf>
      </DotlessI>
      ka
    </span>
  </Wordmark>
);

export default Logo;

const Wordmark = styled.span<{ $size: 'md' | 'lg' }>`
  display: inline-block;
  font-family: ${font.display};
  font-weight: ${fontWeight.regular};
  font-size: ${({ $size }) => ($size === 'lg' ? '2.5rem' : '1.875rem')};
  line-height: 1;
  letter-spacing: -0.015em;
  color: ${color.text.strong};
  white-space: nowrap;
`;

const DotlessI = styled.span`
  position: relative;
`;

/** Sits where the tittle would be, leaning left like a new leaf. */
const Leaf = styled.svg`
  position: absolute;
  left: 50%;
  bottom: 0.86em; /* a hair of air between the leaf and the letter */
  width: 0.36em;
  height: 0.36em;
  max-width: none;
  translate: -0.29em 0; /* optical: puts the leaf base (bottom right) over the stem */
  fill: ${color.accent.default};
  /* Stirs when the logo is touched, on its stem. */
  transform-origin: 85% 85%;
  ${transition('rotate', 'slower', 'out')}

  a:active & {
    rotate: 16deg;
  }

  ${media.canHover`
    a:hover & {
      rotate: 16deg;
    }
  `}
`;
