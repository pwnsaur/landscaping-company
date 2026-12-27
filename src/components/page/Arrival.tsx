'use client';

import { useState, type ReactNode } from 'react';
import styled from 'styled-components';

import { arrive } from '@/design-system';
import { isReturningVisit } from '@/utils/pageChange/pageReturn';

type ArrivalProps = {
  children: ReactNode;
  /** Its turn when several parts arrive one after another, from 0. */
  turn?: number;
};

/** How long after the part before it a part sets off. */
const NEXT_PART_MS = 80;

/** Settles into place when the page opens. A page put back by the Back button simply stands there. */
const Arrival = ({ children, turn = 0 }: ArrivalProps) => {
  const [isSettled] = useState(isReturningVisit);

  return (
    <Part $arrives={!isSettled} style={{ animationDelay: `${turn * NEXT_PART_MS}ms` }}>
      {children}
    </Part>
  );
};

export default Arrival;

const Part = styled.div<{ $arrives: boolean }>`
  ${({ $arrives }) => $arrives && arrive}
`;
